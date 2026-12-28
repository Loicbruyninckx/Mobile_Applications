import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEED_PAGE_SIZE, getGroupFeed } from '../../src/services/feedService';
import { getGroupDetail } from '../../src/services/groupService';
import { getHomeData } from '../../src/services/homeService';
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
    query.maybeSingle = async () => ({ data: { id: 'g1', name: 'Alfa', photo_url: 'banner.jpg' } });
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

beforeEach(() => Object.assign(fake, { queries: [], answers: [], signs: [], error: undefined, hasSession: true }));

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
  it('AC1, AC7: Home vraagt de feed van de gekozen groep, met zoveel ratings als er al stonden, en één keer links', async () => {
    const home = await getHomeData({ groupId: 'g2', feedCount: 40 });
    expect(home.feedGroupId).toBe('g2');
    expect(ratingQueries()).toHaveLength(3);
    expect(ratingQueries().flat()).toContainEqual(['in', 'rating_shares.group_id', ['g2']]);
    expect(ratingQueries().flat()).toContainEqual(['limit', 41]);
    expect(fake.signs.length).toBeLessThanOrEqual(1);
  });

  it('een groep waar je geen lid meer van bent, geeft de feed van al je groepen', async () => {
    expect((await getHomeData({ groupId: 'weg' })).feedGroupId).toBeUndefined();
    expect(ratingQueries().flat().filter(([name]) => name === 'in')).toEqual(Array(2).fill(['in', 'rating_shares.group_id', ['g1', 'g2']]));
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
