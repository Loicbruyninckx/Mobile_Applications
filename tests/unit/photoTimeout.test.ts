import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/i18n/AppError';
import { saveMyAvatar } from '../../src/services/avatarService';
import { getGroupDetail, removeGroupBanner, saveGroupBanner } from '../../src/services/groupService';
import { REQUEST_LIMIT_MS, UPLOAD_LIMIT_MS } from '../../src/services/photoChangeClient';
import { deleteAllMyPhotos, uploadPhoto } from '../../src/services/photoService';
import { supabase } from '../../src/services/supabaseClient';

/**
 * Een netwerk dat stilvalt zonder fout, zoals op Android (review N63). Gebruikt de echte Supabase-clients.
 * Alleen `fetch`, de klok, de sessie en de Expo-pakketten zijn nagebootst.
 */
const OLD = 'user-1/oud.jpg';
const NEW = 'user-1/uuid-1.jpg';

const net = vi.hoisted(() => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://nep.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'nep';
  const session = JSON.stringify({ access_token: 'mijn-token', refresh_token: 'x', token_type: 'bearer', expires_at: 4_000_000_000, user: { id: 'user-1' } });
  return { session, log: [] as string[], aborted: [] as string[], hanging: [] as string[], tokens: [] as string[], stored: '', uuid: 0 };
});

vi.mock('react-native', () => ({ Platform: { OS: 'android' }, AppState: { addEventListener: () => ({}) }, Linking: {} }));
vi.mock('../../src/services/secureSessionStorage', () => ({
  secureSessionStorage: { getItem: async () => net.session, setItem: async () => {}, removeItem: async () => {} },
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++net.uuid}` }));
vi.mock('expo-image-picker', () => ({}));
vi.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({ renderAsync: async () => ({ width: 100, saveAsync: async () => ({ uri: 'file:///klein.jpg' }) }) }),
  },
}));

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

/** Antwoordt zoals Supabase. Een stap in `hanging` antwoordt nooit, en stopt alleen als de app ze zelf afbreekt. */
const fakeFetch: typeof fetch = async (input, init) => {
  const url = String(input);
  if (url.startsWith('file:')) return new Response('foto');
  const method = init?.method ?? 'GET';
  const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
  let step = `${method} ${new URL(url).pathname}`;
  let answer: unknown = {};
  if (url.includes('/object/list/')) [step, answer] = ['lijst', []];
  else if (url.includes('/object/sign/')) [step, answer] = ['link', body.paths.map((path: string) => ({ path, signedURL: `/${path}` }))];
  else if (url.includes('/storage/') && method === 'DELETE') [step, answer] = [`wis ${body.prefixes}`, [{}]];
  else if (url.includes('/storage/')) step = `upload ${url.split('/photos/')[1]}`;
  else if (method === 'PATCH') [step, answer] = [`bewaar ${Object.values(body)}`, { id: 'x' }];
  else if (url.includes('/rest/')) [step, answer] = ['lees', { photo_url: net.stored, avatar_url: net.stored }];
  net.log.push(step);
  net.tokens.push(new Headers(init?.headers).get('authorization') ?? '');

  if (net.hanging.some((start) => step.startsWith(start))) {
    await new Promise((_, reject) =>
      init?.signal?.addEventListener('abort', () => {
        net.aborted.push(step);
        reject(new DOMException('Aborted', 'AbortError'));
      }),
    );
  }
  if (method === 'PATCH') net.stored = String(Object.values(body)[0]);
  return json(answer);
};

/** De tekst die de gebruiker ziet, of "bezig" zolang er geen resultaat is. */
function track(work: Promise<unknown>) {
  const result = { state: 'bezig' };
  work.then(
    () => (result.state = 'gelukt'),
    (e: unknown) => (result.state = e instanceof AppError ? e.text.key : String(e)),
  );
  return result;
}

beforeEach(() => {
  Object.assign(net, { log: [], aborted: [], hanging: [], tokens: [], stored: OLD, uuid: 0 });
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fakeFetch);
});

afterEach(async () => {
  // Maakt de wachtrij leeg voor de volgende test.
  await vi.advanceTimersByTimeAsync(10 * UPLOAD_LIMIT_MS);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('een fotowijziging blijft nooit hangen (N63)', () => {
  it('een upload zonder antwoord wordt echt afgebroken, en het account verwijderen gaat daarna verder', async () => {
    net.hanging = ['upload'];
    const saving = track(saveGroupBanner('g1', 'foto'));
    const deleting = track(deleteAllMyPhotos());

    await vi.advanceTimersByTimeAsync(UPLOAD_LIMIT_MS - 1);
    expect([saving.state, deleting.state, net.log]).toEqual(['bezig', 'bezig', [`upload ${NEW}`]]);
    await vi.advanceTimersByTimeAsync(1);

    expect(net.aborted).toEqual([`upload ${NEW}`]);
    expect([saving.state, deleting.state]).toEqual(['errors.bannerSave', 'gelukt']);
    // De afgebroken upload kan toch aangekomen zijn: eerst dat pad wissen, dan pas de map nakijken.
    expect(net.log).toEqual([`upload ${NEW}`, `wis ${NEW}`, 'lijst']);
    expect(net.stored).toBe(OLD);
  });

  it('ook als het opruimen zelf hangt, komt de wachtrij vrij voor de volgende foto', async () => {
    net.hanging = ['upload', 'wis'];
    const first = track(saveMyAvatar('foto'));
    await vi.advanceTimersByTimeAsync(UPLOAD_LIMIT_MS);
    expect(first.state).toBe('bezig');
    await vi.advanceTimersByTimeAsync(REQUEST_LIMIT_MS);
    expect(first.state).toBe('errors.profilePhotoSave');

    net.hanging = [];
    const second = track(saveMyAvatar('foto'));
    await vi.advanceTimersByTimeAsync(0);
    expect([second.state, net.stored]).toEqual(['gelukt', 'user-1/uuid-2.jpg']);
  });

  it('een afgebroken bewaring volgt de herleesregel: lukt ze later toch, dan bestaat de nieuwe foto nog (N67)', async () => {
    net.hanging = ['bewaar'];
    const saving = track(saveGroupBanner('g1', 'foto'));
    await vi.advanceTimersByTimeAsync(REQUEST_LIMIT_MS);
    expect(saving.state).toBe('errors.bannerSave');
    expect(net.aborted).toEqual([`bewaar ${NEW}`]);
    // Geen "wis": verwerkt de database de wijziging nog, dan wijst het pad naar een bestand dat bestaat.
    expect(net.log).toEqual([`upload ${NEW}`, 'lees', `bewaar ${NEW}`, 'lees']);
  });

  it('hangt ook het herlezen, dan wist de app niets', async () => {
    net.hanging = ['bewaar'];
    const saving = track(saveGroupBanner('g1', 'foto'));
    await vi.advanceTimersByTimeAsync(0);
    net.hanging = ['bewaar', 'lees'];
    await vi.advanceTimersByTimeAsync(2 * REQUEST_LIMIT_MS);
    expect(saving.state).toBe('errors.bannerSave');
    expect(net.log.filter((step) => step.startsWith('wis'))).toEqual([]);
  });

  it('hangt alleen de link na het bewaren, dan is het bewaren toch gelukt', async () => {
    net.hanging = ['link'];
    const saving = saveMyAvatar('foto');
    await vi.advanceTimersByTimeAsync(REQUEST_LIMIT_MS);
    await expect(saving).resolves.toEqual({ path: NEW, uri: undefined });
  });

  it('hangt de sessie, dan vertrekt er niets, ook niet als ze later toch komt', async () => {
    const session = await supabase.auth.getSession();
    let finishSession = () => {};
    vi.spyOn(supabase.auth, 'getSession').mockImplementation(() => new Promise((resolve) => (finishSession = () => resolve(session))));
    const saving = track(saveGroupBanner('g1', 'foto'));
    const removing = track(removeGroupBanner('g1'));
    await vi.advanceTimersByTimeAsync(5 * REQUEST_LIMIT_MS);
    expect([saving.state, removing.state]).toEqual(['errors.bannerSave', 'errors.bannerRemove']);
    finishSession();
    await vi.advanceTimersByTimeAsync(0);
    expect(net.log).toEqual([]);
  });

  it('gebruikt de login van de gebruiker', async () => {
    const saving = track(saveGroupBanner('g1', 'foto'));
    await vi.advanceTimersByTimeAsync(0);
    expect(saving.state).toBe('gelukt');
    expect(new Set(net.tokens)).toEqual(new Set(['Bearer mijn-token']));
  });

  it('laden en de foto van een rating houden geen limiet: een trage upload wordt nooit afgebroken', async () => {
    net.hanging = ['upload', 'lees'];
    const rating = track(uploadPhoto('foto'));
    const detail = track(getGroupDetail('g1'));
    await vi.advanceTimersByTimeAsync(10 * UPLOAD_LIMIT_MS);
    expect([rating.state, detail.state, net.aborted]).toEqual(['bezig', 'bezig', []]);
  });
});
