import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEED_PAGE_SIZE, getGroupFeed, getRatingDetail } from '../../src/services/feedService';
import { getGroupDetail } from '../../src/services/groupService';
import { getCafeDetail } from '../../src/services/cafeService';
import { getHomeData } from '../../src/services/homeService';
import { getTopBeerDetail } from '../../src/services/topBeerService';
import { getMyRatings } from '../../src/services/ratingService';
import { MAX_ROWS, readAllRows } from '../../src/services/readAllRows';

type Call = [name: string, ...args: unknown[]];

/** `queries` toont per vraag de tabel en elke stap. `answers` geeft per vraag aan `ratings` de rijen, in volgorde. */
const fake = vi.hoisted(() => ({
  queries: [] as { table: string; calls: Call[] }[],
  answers: [] as unknown[][],
  signs: [] as string[][],
  error: undefined as unknown,
  hasSession: true,
  cafe: {} as { data?: unknown; error?: unknown },
  /** Het antwoord op de vraag naar één rating. */
  rating: {} as { data?: unknown; error?: unknown },
  beer: {} as { data?: unknown; error?: unknown },
}));

vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));
vi.mock('expo-crypto', () => ({}));
vi.mock('expo-image-picker', () => ({}));
vi.mock('expo-network', () => ({}));
vi.mock('expo-image-manipulator', () => ({}));
vi.mock('../../src/services/supabaseClient', () => {
  const from = (table: string) => {
    const entry = { table, calls: [] as Call[] };
    fake.queries.push(entry);
    const query: Record<string, unknown> = {};
    ['select', 'eq', 'in', 'gte', 'gt', 'or', 'order', 'limit'].forEach((name) => {
      query[name] = (...args: unknown[]) => {
        entry.calls.push([name, ...args]);
        return query;
      };
    });
    const one: Record<string, () => unknown> = { cafes: () => fake.cafe, ratings: () => fake.rating, beers: () => fake.beer };
    query.maybeSingle = async () => one[table]?.() ?? { data: { id: 'g1', name: 'Alfa', photo_url: 'banner.jpg' } };
    query.single = async () => ({ data: { avatar_url: '' } });
    query.then = (resolve: (answer: unknown) => void) => {
      const data = table === 'groups' ? [{ id: 'g1', name: 'Alfa' }, { id: 'g2', name: 'Beta' }] : fake.answers.shift() ?? [];
      resolve({ data, error: table === 'ratings' ? fake.error : undefined });
    };
    return query;
  };
  const storage = {
    from: () => ({
      createSignedUrls: async (paths: string[]) => {
        fake.signs.push(paths);
        return { data: paths.map((path) => ({ path, signedUrl: `link:${path}` })) };
      },
    }),
  };
  const auth = { getSession: async () => ({ data: { session: fake.hasSession ? { user: { id: 'ik' } } : undefined } }) };
  return { supabase: { auth, from, storage } };
});

const MICROSECONDS = '2026-12-28T10:00:00.123456+00:00';
const row = (id: string, values: object = {}) => ({
  id, user_id: 'vriend', beer_id: 'b', score: 4, created_at: MICROSECONDS, photo_url: `${id}.jpg`, beer: { id: 'b', name: 'Bier' },
  author: { username: 'Vriend', avatar_url: 'vriend.jpg' }, rating_shares: [{ group_id: 'g1' }], ...values,
});
const rows = (count: number, prefix = 'r') => Array.from({ length: count }, (_, index) => row(`${prefix}${String(index).padStart(4, '0')}`));
const ratingQueries = () => fake.queries.filter(({ table }) => table === 'ratings').map(({ calls }) => calls);

beforeEach(() => Object.assign(fake, { queries: [], answers: [], signs: [], error: undefined, hasSession: true, rating: {}, beer: { data: { id: 'b', name: 'Bier' } }, cafe: { data: { id: 'c', name: 'De Kroeg', city: 'Leuven' } } }));

describe('Een stuk van de feed (Story_022)', () => {
  it('BR-76: vraagt 21 rijen, geeft er 20, en maakt alleen voor die 20 een link', async () => {
    fake.answers = [rows(21)];
    const page = await getGroupFeed({ groupIds: ['g1', 'g2'] });
    expect(page.ratings).toHaveLength(FEED_PAGE_SIZE);
    expect(page.ratings[0]).toMatchObject({ authorName: 'Vriend', imageUri: 'link:r0000.jpg', authorAvatarUri: 'link:vriend.jpg', groupIds: ['g1'] });
    expect(ratingQueries()[0]).toEqual(expect.arrayContaining([
      ['in', 'rating_shares.group_id', ['g1', 'g2']],
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
      ['limit', 21],
    ]));
    expect(fake.signs).toHaveLength(1);
    expect(fake.signs[0]).not.toContain('r0020.jpg');
  });

  it('BR-77: de cursor is de ruwe tekst van de laatste getoonde rating, met de microseconden', async () => {
    fake.answers = [rows(21)];
    const { nextCursor } = await getGroupFeed({ groupIds: ['g1'] });
    expect(nextCursor).toEqual({ createdAt: MICROSECONDS, id: 'r0019' });
    await getGroupFeed({ groupIds: ['g1'] }, { after: nextCursor });
    expect(ratingQueries()[1]).toContainEqual(['or', `created_at.lt."${MICROSECONDS}",and(created_at.eq."${MICROSECONDS}",id.lt."r0019")`]);
  });

  it('AC3: bij precies 20 is er geen volgend stuk', async () => {
    fake.answers = [rows(20)];
    expect((await getGroupFeed({ groupIds: ['g1'] })).nextCursor).toBeUndefined();
  });

  it('een rij zonder bier valt weg, maar het volgende stuk begint toch op de juiste plaats', async () => {
    fake.answers = [[...rows(19), row('stuk', { beer: undefined }), row('volgende')]];
    const { ratings, nextCursor } = await getGroupFeed({ groupIds: ['g1'] });
    expect(ratings).toHaveLength(19);
    expect(nextCursor?.id).toBe('stuk');
  });

  it('meer dan 1000 rijen geeft Supabase niet, dus een grote verversing blijft daar net onder', async () => {
    await getGroupFeed({ groupIds: ['g1'] }, { count: 5000 });
    expect(ratingQueries()[0]).toContainEqual(['limit', MAX_ROWS]);
  });

  it('zonder groepen is er geen aanvraag, en zonder sessie of bij een fout volgt een melding', async () => {
    expect(await getGroupFeed({ groupIds: [] })).toEqual({ ratings: [], nextCursor: undefined });
    expect(fake.queries).toEqual([]);
    fake.error = { message: 'x' };
    await expect(getGroupFeed({ groupIds: ['g1'] })).rejects.toMatchObject({ text: { key: 'errors.feedLoad' } });
    Object.assign(fake, { error: undefined, hasSession: false });
    await expect(getGroupFeed({ groupIds: ['g1'] })).rejects.toMatchObject({ text: { key: 'errors.feedLoad' } });
  });
});

describe('Home en Mijn ratings (Story_022)', () => {
  it('AC1, AC7: Home vraagt de feed van al je groepen, met zoveel ratings als er al stonden, en één keer links', async () => {
    await getHomeData({ feedCount: 40 });
    expect(ratingQueries()).toHaveLength(3);
    expect(ratingQueries().flat().filter(([name]) => name === 'in')).toEqual(Array(2).fill(['in', 'rating_shares.group_id', ['g1', 'g2']]));
    const feedQuery = ratingQueries().find((calls) => calls.some(([name]) => name === 'limit'));
    expect(feedQuery).toContainEqual(['limit', 41]);
    expect(feedQuery?.some(([name]) => name === 'gte'), 'zonder periode is er geen grens').toBe(false);
    expect(fake.signs.length).toBeLessThanOrEqual(1);
  });

  it('Story_029: een periode geldt voor de feed van Home en voor elk volgend stuk', async () => {
    const since = new Date('2026-12-28T12:00:00Z');
    const limit = ['gte', 'created_at', since.toISOString()];
    await getHomeData({ feedSince: since });
    expect(ratingQueries().find((calls) => calls.some(([name]) => name === 'limit'))).toContainEqual(limit);
    fake.queries = [];
    await getGroupFeed({ groupIds: ['g1'], since }, { after: { createdAt: MICROSECONDS, id: 'r1' } });
    expect(ratingQueries()[0]).toContainEqual(limit);
    expect(ratingQueries()[0].some(([name]) => name === 'or')).toBe(true);
  });

  it('AC2: het groepsdetail haalt de feed van alleen die groep mee op, met alle links in één keer', async () => {
    fake.answers = [[], rows(1)];
    const { feed } = await getGroupDetail('g1');
    expect(feed).toMatchObject({ page: { ratings: [{ id: 'r0000', imageUri: 'link:r0000.jpg' }] } });
    expect(ratingQueries()[0]).toContainEqual(['in', 'rating_shares.group_id', ['g1']]);
    expect(fake.signs).toEqual([['banner.jpg', 'r0000.jpg', 'vriend.jpg']]);
  });

  it('AC2: mislukt alleen de feed, dan komt de groep toch', async () => {
    fake.error = { message: 'x' };
    const { group, feed } = await getGroupDetail('g1');
    expect(group.name).toBe('Alfa');
    expect(feed).toMatchObject({ error: { text: { key: 'errors.feedLoad' } } });
  });

  it('AC6: Mijn ratings leest ook voorbij de grens van 1000 rijen, de nieuwste eerst', async () => {
    fake.answers = [rows(MAX_ROWS), [row('z', { created_at: '2026-12-29T10:00:00+00:00' })]];
    const ratings = await getMyRatings();
    expect(ratings).toHaveLength(MAX_ROWS + 1);
    expect(ratings[0].id).toBe('z');
    expect(ratingQueries()[1]).toContainEqual(['gt', 'id', 'r0999']);
  });

  it('readAllRows stopt na een stuk dat niet vol is', async () => {
    const readPage = vi.fn(async () => [{ id: 'a' }]);
    expect(await readAllRows(readPage)).toEqual([{ id: 'a' }]);
    expect(readPage).toHaveBeenCalledTimes(1);
  });
});

describe('Eén rating (Story_023)', () => {
  it('AC1, BR-79: komt met auteur en links, en zonder filter op groepen, dus ook als ze met niemand gedeeld is', async () => {
    fake.rating = { data: row('r1', { rating_shares: [], review: 'Lekker' }) };
    const rating = await getRatingDetail('r1');
    expect(rating).toMatchObject({ id: 'r1', authorName: 'Vriend', review: 'Lekker', groupIds: [], imageUri: 'link:r1.jpg', authorAvatarUri: 'link:vriend.jpg' });
    expect(ratingQueries()).toHaveLength(1);
    expect(ratingQueries()[0]).toContainEqual(['eq', 'id', 'r1']);
    expect(JSON.stringify(ratingQueries()[0])).not.toContain('!inner');
    expect(fake.signs).toHaveLength(1);
  });

  it('AC3, BR-80: weg, geen toegang en een ongeldig id geven hetzelfde, en vragen geen links', async () => {
    for (const answer of [{}, { error: { code: '22P02' } }]) {
      fake.rating = answer;
      expect(await getRatingDetail('weg')).toBeUndefined();
    }
    expect(fake.signs).toEqual([]);
  });

  it('AC3: een andere fout of een verlopen sessie is geen "niet gevonden"', async () => {
    fake.rating = { error: { code: '500' } };
    await expect(getRatingDetail('r1')).rejects.toMatchObject({ text: { key: 'errors.ratingLoad' } });
    Object.assign(fake, { rating: {}, hasSession: false });
    await expect(getRatingDetail('r1')).rejects.toMatchObject({ text: { key: 'errors.ratingLoad' } });
  });
});

describe('Wie ratete een topper (Story_024)', () => {
  const NOW = new Date('2026-12-28T12:00:00Z');

  it('BR-81, AC2: de kaart op Home en de lijst stellen dezelfde vraag, met hetzelfde begin, en komen op hetzelfde uit', async () => {
    const drinks = [row('r1', { score: 5 }), row('r2', { score: 4 }), row('r3', { score: 2 })];
    fake.answers = [drinks];
    const home = await getHomeData({ now: NOW });
    const [homeQuery] = ratingQueries();
    fake.queries = [];
    fake.answers = [drinks];
    const detail = await getTopBeerDetail('b', new Date(home.weekStart));
    expect(home.weekStart).toBe('2026-12-21T12:00:00.000Z');
    expect(ratingQueries()).toEqual([[...homeQuery, ['eq', 'beer_id', 'b']]]);
    expect(detail?.averageScore).toBe(home.topBeers[0].averageScore);
    expect(detail?.ratings).toHaveLength(home.topBeers[0].ratingCount);
  });

  it('AC1, BR-82: elke rating komt met auteur en links, ook twee van dezelfde persoon', async () => {
    fake.answers = [[row('r1'), row('r2')]];
    const detail = await getTopBeerDetail('b', NOW);
    expect(detail?.ratings.map(({ id, authorName, imageUri }) => [id, authorName, imageUri])).toEqual([['r1', 'Vriend', 'link:r1.jpg'], ['r2', 'Vriend', 'link:r2.jpg']]);
  });

  it('AC5: zonder ratings is er geen gemiddelde, een onbekend of ongeldig id is geen fout, een andere fout wel', async () => {
    expect(await getTopBeerDetail('b', NOW)).toMatchObject({ beer: { name: 'Bier' }, ratings: [], averageScore: undefined });
    for (const answer of [{}, { error: { code: '22P02' } }]) {
      fake.beer = answer;
      expect(await getTopBeerDetail('weg', NOW)).toBeUndefined();
    }
    fake.beer = { error: { code: '500' } };
    await expect(getTopBeerDetail('b', NOW)).rejects.toMatchObject({ text: { key: 'errors.topBeerLoad' } });
    Object.assign(fake, { beer: { data: { id: 'b' } }, error: { message: 'x' } });
    await expect(getTopBeerDetail('b', NOW)).rejects.toMatchObject({ text: { key: 'errors.topBeerLoad' } });
  });
});

describe('Het café (Story_021)', () => {
  const score = (id: string, value: number) => ({ id, score: value, rating_shares: [{ group_id: 'g1' }, { group_id: 'g2' }] });

  it('BR-74, BR-75: het gemiddelde en het aantal gaan over alle ratings in mijn groepen, ook voorbij 1000 rijen', async () => {
    // De scores en de feed worden samen gevraagd. Daarna volgt de rest van de scores.
    fake.answers = [Array.from({ length: MAX_ROWS }, (_, index) => score(`s${String(index).padStart(4, '0')}`, 3)), rows(1), [score('z1', 5), score('z2', 1)]];
    const detail = await getCafeDetail('c');
    expect(detail).toMatchObject({ cafe: { name: 'De Kroeg' }, ratingCount: 1002, averageScore: 3 });
    expect(detail?.feed.ratings).toHaveLength(1);
    ratingQueries().forEach((calls) => {
      expect(calls).toContainEqual(['in', 'rating_shares.group_id', ['g1', 'g2']]);
      expect(calls).toContainEqual(['eq', 'cafe_id', 'c']);
    });
    expect(ratingQueries()[2]).toContainEqual(['gt', 'id', 's0999']);
    expect(fake.signs).toHaveLength(1);
  });

  it('zonder ratings is er geen gemiddelde', async () => {
    expect(await getCafeDetail('c')).toMatchObject({ ratingCount: 0, averageScore: undefined });
  });

  it('AC4: een onbekend of ongeldig id is geen fout, een andere fout wel', async () => {
    fake.cafe = {};
    expect(await getCafeDetail('weg')).toBeUndefined();
    fake.cafe = { error: { code: '22P02' } };
    expect(await getCafeDetail('geen-uuid')).toBeUndefined();
    expect(ratingQueries()).toEqual([]);
    fake.cafe = { error: { code: '500' } };
    await expect(getCafeDetail('c')).rejects.toMatchObject({ text: { key: 'errors.cafeLoad' } });
  });
});
