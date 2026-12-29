import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasSeenIntro, markIntroSeen, updateUsername } from '../../src/services/authService';

const URL = 'https://nep.supabase.co';
const KEY = 'sb-nep-auth-token';

/** De echte Supabase-client met een nagebootst netwerk. Alleen zo is te zien wat er met de bewaarde login gebeurt (review N75). */
const fake = vi.hoisted(() => ({ client: undefined as SupabaseClient | undefined, store: new Map<string, string>() }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('../../src/services/supabaseClient', () => ({
  removeStoredSession: vi.fn(),
  supabaseConfig: { url: 'https://nep.supabase.co', anonKey: 'anon' },
  get supabase() {
    return fake.client;
  },
}));

const user = (name: string, metadata: object = {}) => ({ id: name, aud: 'authenticated', email: `${name}@voorbeeld.be`, app_metadata: {}, user_metadata: { username: name, ...metadata }, created_at: '' });
const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = (name: string) => `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64({ sub: name, exp: 4_000_000_000 })}.x`;
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

interface Call { method: string; auth: string; body: unknown }
let calls: Call[] = [];
/** Het antwoord op `/auth/v1/user`. De test kan het laten wachten. */
let answer: (init: RequestInit) => Promise<Response>;

const session = (name: string, metadata: object = {}) => ({ access_token: token(name), refresh_token: name, token_type: 'bearer', expires_in: 3600, expires_at: 4_000_000_000, user: user(name, metadata) });
/** Het antwoord op het vernieuwen van de login. */
let refresh: (name: string) => Promise<Response>;

const network: typeof fetch = async (input, init = {}) => {
  const url = String(input);
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
  if (url.includes('/token?grant_type=refresh_token')) return refresh(String(body.refresh_token));
  if (url.includes('/token')) {
    const name = String(body.email).split('@')[0];
    return reply(session(name));
  }
  if (url.includes('/logout')) return new Response(undefined, { status: 204 });
  if (url.includes('/profiles')) return reply({ username: 'Nieuw' });
  if (url !== `${URL}/auth/v1/user`) throw new Error(`Onverwachte aanvraag: ${url}`);
  calls.push({ method: init.method ?? 'GET', auth: new Headers(init.headers).get('Authorization') ?? '', body });
  return answer(init);
};

const logIn = async (name: string) => {
  await fake.client?.auth.signInWithPassword({ email: `${name}@voorbeeld.be`, password: 'x' });
};
const storedUser = () => (fake.store.has(KEY) ? JSON.parse(fake.store.get(KEY) ?? '{}').user.id : 'niemand');

beforeEach(async () => {
  calls = [];
  fake.store.clear();
  vi.stubGlobal('fetch', network);
  answer = async () => reply(user('anna', { seen_intro: true }));
  refresh = async (name) => reply(session(name, { username: 'Nieuw' }));
  const storage = {
    getItem: (key: string) => fake.store.get(key) ?? null,
    setItem: (key: string, value: string) => void fake.store.set(key, value),
    removeItem: (key: string) => void fake.store.delete(key),
  };
  fake.client = createClient(URL, 'anon', { auth: { storage, storageKey: KEY, autoRefreshToken: false } });
  await logIn('anna');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('De uitleg per account (Story_026, BR-88)', () => {
  it.each([
    ['een nieuw account', {}, false],
    ['een account dat ze zag, ook al weet de bewaarde login dat niet', { seen_intro: true }, true],
    ['een onverwachte waarde', { seen_intro: 'ja' }, false],
  ])('%s', async (_name, metadata, expected) => {
    answer = async () => reply(user('anna', metadata));
    await expect(hasSeenIntro()).resolves.toBe(expected);
    expect(calls).toEqual([{ method: 'GET', auth: `Bearer ${token('anna')}`, body: undefined }]);
  });

  it.each([
    ['een fout van de server', async () => reply({}, 500)],
    ['geen verbinding', async () => Promise.reject(new TypeError('Network request failed'))],
  ])('BR-89, AC3: bij %s volgt een fout, en geen "nog niet gezien"', async (_name, failure) => {
    answer = failure;
    await expect(hasSeenIntro()).rejects.toThrow();
    await expect(markIntroSeen()).rejects.toThrow();
  });

  it('zonder login vertrekt er niets', async () => {
    await fake.client?.auth.signOut();
    await expect(hasSeenIntro()).rejects.toThrow();
    await expect(markIntroSeen()).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it('bewaart alleen dit ene gegeven, zodat de gebruikersnaam in de metadata blijft staan', async () => {
    await markIntroSeen();
    expect(calls).toEqual([{ method: 'PUT', auth: `Bearer ${token('anna')}`, body: { data: { seen_intro: true } } }]);
  });
});

describe('Een traag antwoord raakt de login op het toestel niet aan (review N75)', () => {
  const ACTIONS = [
    ['de uitleg bewaren', markIntroSeen],
    ['de naam wijzigen', () => updateUsername('Nieuw')],
    ['vragen of de uitleg gezien is', hasSeenIntro],
  ] as const;

  /** Laat de aanvraag van Anna wachten, en geeft een functie om het antwoord alsnog te sturen. */
  const startSlow = async (action: () => Promise<unknown>, status = 200) => {
    let send: () => void = () => {};
    answer = () => new Promise((resolve) => {
      send = () => resolve(reply(status === 200 ? user('anna') : { code: 'session_not_found', error_code: 'session_not_found' }, status));
    });
    const done = action().catch(() => undefined);
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    return async () => {
      send();
      await done;
    };
  };

  it.each(ACTIONS)('%s: na uitloggen komt Anna niet terug', async (_name, action) => {
    const finish = await startSlow(action);
    await fake.client?.auth.signOut();
    await finish();
    expect(storedUser()).toBe('niemand');
  });

  it.each(ACTIONS)('%s: logt Bert intussen in, dan blijft hij ingelogd, ook als de sessie van Anna niet meer bestaat', async (_name, action) => {
    for (const status of [200, 403]) {
      calls = [];
      await logIn('anna');
      const finish = await startSlow(action, status);
      await fake.client?.auth.signOut();
      await logIn('bert');
      await finish();
      expect(storedUser()).toBe('bert');
      expect((await fake.client?.auth.getSession())?.data.session?.access_token).toBe(token('bert'));
    }
  });

  it('na een nieuwe naam staat die ook in de bewaarde login, voor een start zonder internet (Story_008, AC1)', async () => {
    await updateUsername('Nieuw');
    expect(JSON.parse(fake.store.get(KEY) ?? '{}').user.user_metadata.username).toBe('Nieuw');
  });

  it.each(['niemand', 'bert'])('ook een traag vernieuwde login van Anna telt niet meer, daarna is ingelogd: %s', async (next) => {
    let send: () => void = () => {};
    const asked = new Promise<void>((onAsked) => {
      refresh = (name) => new Promise((resolve) => {
        send = () => resolve(reply(session(name)));
        onAsked();
      });
    });
    const saved = updateUsername('Nieuw');
    await asked;
    await fake.client?.auth.signOut();
    if (next !== 'niemand') await logIn(next);
    send();
    await saved;
    expect(storedUser()).toBe(next);
  });

  it('antwoordt de server niet, dan stopt het na 15 seconden, en is de naam toch gewijzigd', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    answer = (init) => {
      signal = init.signal;
      return new Promise(() => {});
    };
    const saved = expect(updateUsername('Nieuw')).resolves.toBe('Nieuw');
    await vi.advanceTimersByTimeAsync(15_000);
    await saved;
    expect(signal?.aborted).toBe(true);
  });
});
