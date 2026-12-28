import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TranslationKey } from '../../src/i18n';
import { AppError } from '../../src/i18n/AppError';
import { getMyAvatar, removeMyAvatar, saveMyAvatar } from '../../src/services/avatarService';
import { getGroup, getGroupDetail, getMyGroupList, getMyGroups, removeGroupBanner, saveGroupBanner } from '../../src/services/groupService';
import { getHomeData } from '../../src/services/homeService';
import { deleteAllMyPhotos } from '../../src/services/photoService';

/**
 * De volgorde van ADR006 voor de profielfoto (Story_016) en de banner (Story_017), met een nagebootste Supabase.
 * `log` toont elke aanvraag in volgorde. `answers` geeft per stap een ander antwoord dan "gelukt".
 */
const OLD = 'user-1/oud.jpg';
const NEW = 'user-1/uuid-1.jpg';
/** Een weigering van de database, met de status van PostgREST. */
const NO_ROW = { code: 'PGRST116', message: '0 rows' };
const NETWORK = { code: '', message: 'Failed to fetch' };

type Answer = { data?: unknown; error?: unknown; status?: number };
type Hook = () => Answer | undefined | Promise<Answer | undefined>;

const fake = vi.hoisted(() => ({
  log: [] as string[],
  /** Het pad dat in de database staat. */
  stored: '' as string | null,
  reads: [] as Hook[],
  saves: [] as Hook[],
  uploads: [] as Hook[],
  removes: [] as Hook[],
  signs: [] as string[][],
  tables: {} as Record<string, unknown[]>,
  files: [] as string[],
  uuid: 0,
}));

vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));
vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++fake.uuid}` }));
vi.mock('expo-image-picker', () => ({}));
vi.mock('expo-network', () => ({}));
vi.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: (uri: string) => ({
      renderAsync: async () => {
        if (uri === 'stuk') throw new Error('Could not load the image');
        return { width: 100, saveAsync: async () => ({ uri: 'file:///klein.jpg' }) };
      },
    }),
  },
}));

vi.mock('../../src/services/supabaseClient', () => {
  /** Voert eerst het ingestelde antwoord uit. Zonder zo een antwoord lukt de stap. */
  const run = async (step: string, hooks: Hook[], normal: () => Answer) => {
    fake.log.push(step);
    return (await hooks.shift()?.()) ?? normal();
  };
  const listQuery = (table: string) => {
    const query: Record<string, unknown> = {};
    ['eq', 'in', 'gte', 'order', 'limit'].forEach((name) => (query[name] = () => query));
    query.maybeSingle = async () => ({ data: fake.tables[table][0] ?? null, error: null });
    query.then = (resolve: (answer: Answer) => void) => resolve({ data: fake.tables[table] ?? [], error: null });
    return query;
  };
  const from = (table: string) => ({
    select: (columns: string) => {
      if (columns !== 'avatar_url' && columns !== 'photo_url') return listQuery(table);
      return { eq: () => ({ single: () => run(`lees ${table}`, fake.reads, () => ({ data: { [columns]: fake.stored }, error: null })) }) };
    },
    update: (values: Record<string, string>) => {
      const path = Object.values(values)[0];
      const save = () => {
        fake.stored = path;
        return { data: { id: 'x' }, error: null };
      };
      return { eq: () => ({ select: () => ({ single: () => run(`bewaar ${table} ${path || 'leeg'}`, fake.saves, save) }) }) };
    },
  });
  const storage = {
    from: () => ({
      upload: (path: string) => run(`upload ${path}`, fake.uploads, () => ({ error: null })),
      remove: (paths: string[]) => run(`wis ${paths.join()}`, fake.removes, () => ({ data: paths, error: null })),
      list: async () => ({ data: fake.files.splice(0).map((name) => ({ name })), error: null }),
      createSignedUrls: async (paths: string[]) => {
        fake.signs.push(paths);
        return { data: paths.map((path) => ({ path, signedUrl: `link:${path}`, error: null })), error: null };
      },
    }),
  };
  const auth = { getSession: async () => ({ data: { session: { user: { id: 'user-1' } } } }) };
  return { supabase: { auth, from, storage }, removeStoredSession: vi.fn() };
});
// De echte client met tijdslimiet staat in photoTimeout.test.ts.
vi.mock('../../src/services/photoChangeClient', async () => {
  const { supabase } = await vi.importMock<{ supabase: unknown }>('../../src/services/supabaseClient');
  return { getPhotoChangeClient: () => supabase, getPhotoUserId: async () => 'user-1' };
});

beforeEach(() => {
  Object.assign(fake, { log: [], stored: OLD, reads: [], saves: [], uploads: [], removes: [], signs: [], tables: {}, files: [], uuid: 0 });
  vi.stubGlobal('fetch', async () => new Response('foto'));
});

const fail = (error: unknown, status = 0): Hook => () => ({ data: null, error, status });

interface Target {
  name: string;
  table: string;
  save: (uri: string) => Promise<unknown>;
  remove: () => Promise<void>;
  saveError: TranslationKey;
  removeError: TranslationKey;
}

const TARGETS: Target[] = [
  { name: 'profielfoto', table: 'profiles', save: saveMyAvatar, remove: removeMyAvatar, saveError: 'errors.profilePhotoSave', removeError: 'errors.profilePhotoRemove' },
  {
    name: 'banner',
    table: 'groups',
    save: (uri) => saveGroupBanner('g1', uri),
    remove: () => removeGroupBanner('g1'),
    saveError: 'errors.bannerSave',
    removeError: 'errors.bannerRemove',
  },
];

/** De sleutel van de fout die de gebruiker ziet. */
const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => 'gelukt',
    (e: unknown) => (e instanceof AppError ? e.text.key : `onverwacht: ${String(e)}`),
  );

describe.each(TARGETS)('$name (ADR006)', ({ table, save, remove, saveError, removeError }) => {
  const UPLOAD = `upload ${NEW}`;
  const READ = `lees ${table}`;
  const SAVE = `bewaar ${table} ${NEW}`;
  const CLEAR = `bewaar ${table} leeg`;

  it('vervangen: uploaden, huidig pad lezen, bewaren, en pas dan het oude bestand wissen', async () => {
    expect(await save('foto')).toEqual({ path: NEW, uri: `link:${NEW}` });
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, `wis ${OLD}`]);
    expect(fake.signs).toEqual([[NEW]]);
  });

  it.each(['', null])('toevoegen bij %j: er is niets om te wissen', async (stored) => {
    fake.stored = stored;
    await save('foto');
    expect(fake.log).toEqual([UPLOAD, READ, SAVE]);
  });

  it('mislukt het wissen van de oude foto, dan is het bewaren toch gelukt', async () => {
    fake.removes = [fail({ message: 'x' })];
    expect(await errorOf(save('foto'))).toBe('gelukt');
    fake.removes = [() => Promise.reject(new Error('x'))];
    expect(await errorOf(save('foto'))).toBe('gelukt');
  });

  it('mislukt de upload, dan wordt er niets gelezen, bewaard of gewist, en zwijgt de melding over een rating', async () => {
    fake.uploads = [fail({ message: 'x', status: 500 })];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(fake.log).toEqual([UPLOAD]);
  });

  it('komt er geen antwoord op de upload, dan wist de app dat pad ook, want de foto kan toch aangekomen zijn (N63)', async () => {
    fake.uploads = [fail({ message: 'Aborted' })];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(fake.log).toEqual([UPLOAD, `wis ${NEW}`]);
  });

  it('een onleesbare foto houdt haar eigen melding en wordt niet geüpload', async () => {
    expect(await errorOf(save('stuk'))).toBe('errors.photoOpen');
    expect(fake.log).toEqual([]);
  });

  it('is het huidige pad niet te lezen, dan verdwijnt de nieuwe upload en wordt er niets bewaard', async () => {
    fake.reads = [fail(NETWORK)];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(fake.log).toEqual([UPLOAD, READ, `wis ${NEW}`]);
    expect(fake.stored).toBe(OLD);
  });

  it('bewaarfout, en het nieuwe pad staat er toch: gelukt, en het oude bestand gaat weg', async () => {
    fake.saves = [
      () => {
        fake.stored = NEW;
        return { data: null, error: NETWORK };
      },
    ];
    expect(await errorOf(save('foto'))).toBe('gelukt');
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, READ, `wis ${OLD}`]);
  });

  it.each([
    ['geen antwoord', NETWORK, 0],
    ['een 5xx met een code', { code: '57014', message: 'timeout' }, 500],
    ['een 503 van een tussenliggende server', { message: 'Service Unavailable' }, 503],
    ['een 4xx die niet van de database komt', { message: 'Request Timeout' }, 408],
  ])('bewaarfout door %s, en het oude pad staat er nog: de upload blijft, want de wijziging kan later nog doorgaan (N67)', async (_, error, status) => {
    fake.saves = [fail(error, status)];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, READ]);
  });

  it.each([
    ['PGRST116', 406],
    ['42501', 403],
    ['23514', 400],
  ])('de database weigert met %s: de upload gaat meteen weg, zonder herlezen (N67)', async (code, status) => {
    fake.saves = [fail({ code, message: 'x' }, status)];
    expect(await errorOf(save('foto'))).not.toBe('gelukt');
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, `wis ${NEW}`]);
    expect(fake.stored).toBe(OLD);
  });

  it('bewaarfout, en niet te weten of het pad er staat: er wordt niets gewist', async () => {
    fake.saves = [fail(NETWORK)];
    fake.reads = [() => undefined, fail(NETWORK)];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, READ]);
  });

  it('geen gewijzigde rij is een fout, geen succes', async () => {
    fake.saves = [fail(NO_ROW, 406)];
    expect(await errorOf(save('foto'))).toBe(table === 'groups' ? 'errors.bannerDenied' : saveError);
    expect(fake.log.at(-1)).toBe(`wis ${NEW}`);
  });

  it('verwijderen: eerst het pad leegmaken met een lege tekst, dan het bestand', async () => {
    await remove();
    expect(fake.log).toEqual([READ, CLEAR, `wis ${OLD}`]);
    expect(fake.stored).toBe('');
    expect(fake.signs).toEqual([]);
  });

  it('verwijderen mislukt: het bestand blijft staan', async () => {
    fake.saves = [fail(NETWORK)];
    expect(await errorOf(remove())).toBe(removeError);
    expect(fake.log).toEqual([READ, CLEAR, READ]);
  });

  it('verwijderen geeft een fout, maar het pad is toch leeg: gelukt', async () => {
    fake.saves = [
      () => {
        fake.stored = null;
        return { data: null, error: NETWORK };
      },
    ];
    expect(await errorOf(remove())).toBe('gelukt');
    expect(fake.log.at(-1)).toBe(`wis ${OLD}`);
  });

  it('twee wijzigingen tegelijk gaan na elkaar: er blijft geen bestand achter', async () => {
    await Promise.all([save('foto'), save('foto')]);
    const second = NEW.replace('uuid-1', 'uuid-2');
    expect(fake.log).toEqual([UPLOAD, READ, SAVE, `wis ${OLD}`, `upload ${second}`, READ, `bewaar ${table} ${second}`, `wis ${NEW}`]);
  });

  it('na een fout werkt de volgende wijziging gewoon', async () => {
    fake.uploads = [() => Promise.reject(new Error('x'))];
    expect(await errorOf(save('foto'))).toBe(saveError);
    expect(await errorOf(save('foto'))).toBe('gelukt');
  });
});

describe('Banner geweigerd door de database (Story_017, AC3)', () => {
  it.each(['PGRST116', '42501'])('%s zegt dat alleen de maker dat kan, bij bewaren en bij verwijderen', async (code) => {
    fake.saves = [fail({ code }), fail({ code })];
    expect(await errorOf(saveGroupBanner('g1', 'foto'))).toBe('errors.bannerDenied');
    expect(await errorOf(removeGroupBanner('g1'))).toBe('errors.bannerDenied');
  });
});

describe('Account verwijderen tijdens het bewaren van een foto (Story_009, Story_017)', () => {
  it('wacht tot de foto klaar is, en ruimt pas dan de map op', async () => {
    let finishUpload = () => {};
    fake.uploads = [() => new Promise((resolve) => (finishUpload = () => resolve({ error: null })))];
    const saving = saveGroupBanner('g1', 'foto');
    fake.files = ['uuid-1.jpg'];
    const deleting = deleteAllMyPhotos();
    await vi.waitFor(() => expect(fake.log).toEqual([`upload ${NEW}`]));
    finishUpload();
    await Promise.all([saving, deleting]);
    expect(fake.log.slice(-2)).toEqual([`wis ${OLD}`, `wis ${NEW}`]);
  });
});

describe("Links voor de foto's: één aanvraag per scherm (Story_016 en Story_017, AC1)", () => {
  const GROUP = { id: 'g1', name: 'Alfa', photo_url: 'maker/banner.jpg', created_by: 'maker' };
  const profile = (username: string, avatar_url: string | null) => ({ username, avatar_url });

  beforeEach(() => {
    fake.tables = {
      groups: [GROUP, { ...GROUP, id: 'g2', photo_url: '' }, { ...GROUP, id: 'g3', photo_url: null }],
      group_members: [
        { user_id: 'maker', profile: profile('Maker', 'maker/a.jpg') },
        { user_id: 'user-1', profile: profile('Ik', '') },
      ],
    };
  });

  it('de lijst op Groepen, waarbij lege tekst en null allebei "geen banner" zijn', async () => {
    const groups = await getMyGroupList();
    expect(groups.map((group) => group.bannerUri)).toEqual(['link:maker/banner.jpg', undefined, undefined]);
    expect(fake.signs).toEqual([['maker/banner.jpg']]);
  });

  it('het groepsdetail: de banner en de leden samen', async () => {
    const { banner, members } = await getGroupDetail('g1');
    expect(banner).toEqual({ path: 'maker/banner.jpg', uri: 'link:maker/banner.jpg' });
    expect(members.map((member) => member.avatarUri)).toEqual(['link:maker/a.jpg', undefined]);
    expect(fake.signs).toEqual([['maker/banner.jpg', 'maker/a.jpg']]);
  });

  it('joinen en Toevoegen vragen geen links op', async () => {
    await getGroup('g1');
    await getMyGroups();
    expect(fake.signs).toEqual([]);
  });

  it('Home: de auteur van een rating en de eigen foto, samen met de bierfoto', async () => {
    fake.tables.ratings = [
      { id: 'r1', user_id: 'maker', beer_id: 'b', score: 4, photo_url: 'maker/bier.jpg', beer: { id: 'b', name: 'Bier' }, author: profile('Maker', 'maker/a.jpg') },
    ];
    const home = await getHomeData();
    expect(home.feed[0]).toMatchObject({ authorName: 'Maker', authorAvatarUri: 'link:maker/a.jpg', imageUri: 'link:maker/bier.jpg' });
    expect(home.myAvatar).toEqual({ path: OLD, uri: `link:${OLD}` });
    expect(fake.signs.map((paths) => [...paths].sort())).toEqual([['maker/a.jpg', 'maker/bier.jpg', OLD]]);
  });

  it('Home laadt ook als de eigen foto niet te lezen is', async () => {
    fake.reads = [fail(NETWORK)];
    expect((await getHomeData()).myAvatar).toBeUndefined();
  });

  it('zonder profielfoto is er geen aanvraag voor een link', async () => {
    fake.stored = '';
    expect(await getMyAvatar()).toEqual({});
    expect(fake.signs).toEqual([]);
  });
});
