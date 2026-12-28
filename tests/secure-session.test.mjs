/**
 * Test voor Story_001: de sessie op Android bewaren, herstellen en wissen.
 * Uitvoeren: node --test tests/secure-session.test.mjs (duurt ongeveer 2 minuten door de vaste wachttijden van Supabase)
 *
 * Gebruikt de echte adapter, Supabase-client, authService en store. SecureStore, AppState en het netwerk
 * zijn nagebootst. Dit bewijst dus niet dat het op een echt toestel werkt.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-test-'));
const outFile = join(outDir, 'app.cjs');
const require = createRequire(import.meta.url);
const realFetch = globalThis.fetch;

/** Wat er "op het toestel" staat. Blijft bestaan als de app herstart. */
const device = new Map();
const unreadable = new Set();
let online = true;
let username = 'test';
let running;

globalThis.fakeSecureStore = {
  getItemAsync: async (key) => {
    if (unreadable.has(key)) throw new Error('onleesbaar');
    return device.get(key) ?? null;
  },
  setItemAsync: async (key, value) => {
    if (!/^[\w.-]+$/.test(key)) throw new Error(`Ongeldige sleutel: ${key}`);
    const bytes = Buffer.byteLength(value, 'utf8');
    if (bytes > 2048) throw new Error(`Waarde te groot: ${bytes} bytes`);
    // Via bytes heen en terug, net als op een toestel. Een halve emoji gaat dan verloren.
    device.set(key, Buffer.from(value, 'utf8').toString('utf8'));
    unreadable.delete(key);
  },
  deleteItemAsync: async (key) => {
    device.delete(key);
    unreadable.delete(key);
  },
};

const mocks = {
  'react-native': `module.exports = { Platform: { OS: 'android' }, AppState: { addEventListener: () => ({ remove() {} }) } };`,
  // Sinds Story_016 laadt deze code ook photoService. De test gebruikt geen foto's.
  'expo-crypto': 'module.exports = {};',
  'expo-image-manipulator': 'module.exports = {};',
  'expo-image-picker': 'module.exports = {};',
  'expo-secure-store': 'module.exports = globalThis.fakeSecureStore;',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function newSession() {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: 'user-1', exp })}.bmVw`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: exp,
    refresh_token: 'nep',
    user: { id: 'user-1', aud: 'authenticated', email: 'test@voorbeeld.be', user_metadata: { username } },
  };
}

async function fakeFetch(input) {
  if (!online) throw new TypeError('Network request failed');
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes('/auth/v1/token')) return json(newSession());
  if (url.includes('/auth/v1/logout')) return new Response(null, { status: 204 });
  if (url.includes('/rest/v1/profiles')) return json([{ username }]);
  throw new Error(`Onverwachte aanvraag: ${url}`);
}

/** Start de app opnieuw: alle code en het geheugen zijn nieuw, alleen `device` blijft. */
async function startApp() {
  await running?.supabase.auth.stopAutoRefresh();
  delete require.cache[require.resolve(outFile)];
  running = require(outFile);
  await running.useAuthStore.getState().init();
  return running;
}

const isLoggedIn = () => running.useAuthStore.getState().isAuthenticated;
const login = () => running.useAuthStore.getState().login('test@voorbeeld.be', 'wachtwoord');
const countKey = () => [...device.keys()].find((key) => key.endsWith('.count'));

function expireToken() {
  const base = countKey().slice(0, -'.count'.length);
  const chunks = [...Array(Number(device.get(countKey()))).keys()].map((index) => device.get(`${base}.${index}`));
  const session = { ...JSON.parse(chunks.join('')), expires_at: Math.floor(Date.now() / 1000) - 60 };
  return running.secureSessionStorage.setItem(base, JSON.stringify(session));
}

before(async () => {
  globalThis.fetch = fakeFetch;
  await build({
    stdin: {
      contents: `
        export { supabase } from './src/services/supabaseClient';
        export { secureSessionStorage } from './src/services/secureSessionStorage';
        export { useAuthStore } from './src/state/useAuthStore';`,
      resolveDir: root,
    },
    outfile: outFile,
    bundle: true,
    inject: [join(root, 'tests/support/dutch.ts')],
    platform: 'node',
    format: 'cjs',
    logLevel: 'error',
    define: {
      'process.env.EXPO_PUBLIC_SUPABASE_URL': '"https://nep.supabase.co"',
      'process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY': '"nep"',
    },
    plugins: [
      {
        name: 'mocks',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^(react-native|expo-.*)$/ }, ({ path }) => ({ path, namespace: 'mock' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: mocks[path] }));
        },
      },
    ],
  });
});

beforeEach(async () => {
  device.clear();
  unreadable.clear();
  online = true;
  username = 'test';
  await startApp();
});

after(async () => {
  await running?.supabase.auth.stopAutoRefresh();
  globalThis.fetch = realFetch;
  rmSync(outDir, { recursive: true, force: true });
});

test('AC1: na een herstart ben je nog ingelogd', async () => {
  assert.equal(isLoggedIn(), false);
  await login();
  await startApp();
  assert.equal(isLoggedIn(), true);
  assert.equal(running.useAuthStore.getState().user.email, 'test@voorbeeld.be');
});

test('AC1, AC2: een grote sessie met emoji overleeft een herstart', async () => {
  username = '🍺'.repeat(1500);
  await login();
  assert.ok(Number(device.get(countKey())) > 5);
  await startApp();
  assert.equal(isLoggedIn(), true);
  assert.equal(running.useAuthStore.getState().user.username, username);
});

test('AC2: waarden van elke lengte rond de grens komen identiek terug', async () => {
  const { secureSessionStorage: storage } = running;
  for (const length of [0, 1, 599, 600, 601, 1199, 1200, 1201, 9000]) {
    for (const value of ['x'.repeat(length), '€'.repeat(length), `${'x'.repeat(length)}🍺${'x'.repeat(700)}`]) {
      await storage.setItem('proef', value);
      assert.equal(await storage.getItem('proef'), value);
    }
  }
});

test('AC2: een kortere sessie laat geen oude stukken achter', async () => {
  const { secureSessionStorage: storage } = running;
  await storage.setItem('proef', 'a'.repeat(9000));
  await storage.setItem('proef', 'b'.repeat(700));
  assert.deepEqual([...device.keys()].sort(), ['proef.0', 'proef.1', 'proef.count']);
  assert.equal(await storage.getItem('proef'), 'b'.repeat(700));
});

test('AC3: ontbreekt of hapert een deel, dan start de app op het loginscherm en kan je opnieuw inloggen', async () => {
  username = 'x'.repeat(3000);
  await login();
  const complete = new Map(device);
  for (const key of complete.keys()) {
    for (const damage of [() => device.delete(key), () => unreadable.add(key)]) {
      device.clear();
      unreadable.clear();
      for (const [name, value] of complete) device.set(name, value);
      damage();
      await startApp();
      assert.equal(isLoggedIn(), false, `ingelogd ondanks beschadigd ${key}`);
      assert.equal(running.useAuthStore.getState().isInitialized, true);
      await login();
      await startApp();
      assert.equal(isLoggedIn(), true, `opnieuw inloggen mislukt na beschadigd ${key}`);
    }
  }
});

test('AC4: na uitloggen is alles gewist en blijf je uitgelogd na een herstart', async () => {
  username = 'x'.repeat(3000);
  await login();
  assert.ok(device.size > 2);
  await running.useAuthStore.getState().logout();
  assert.equal(isLoggedIn(), false);
  assert.deepEqual([...device.keys()], []);
  await startApp();
  assert.equal(isLoggedIn(), false);
});

test('AC5: offline gestart met een verlopen token, daarna vanzelf weer ingelogd', { timeout: 180_000 }, async () => {
  await login();
  await expireToken();
  online = false;
  await startApp();
  assert.equal(isLoggedIn(), false);
  assert.ok(countKey(), 'de sessie moet bewaard blijven');

  online = true;
  const deadline = Date.now() + 120_000;
  while (!isLoggedIn() && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 500));
  assert.equal(isLoggedIn(), true);
});
