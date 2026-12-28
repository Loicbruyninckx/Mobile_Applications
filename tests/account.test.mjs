/**
 * Test voor Story_009: het account verwijderen.
 * Uitvoeren: node --test tests/account.test.mjs
 *
 * Gebruikt de echte accountService, photoService, authService en supabaseClient. Supabase en SecureStore zijn
 * nagebootst: er wordt nooit een echt account verwijderd. Dit bewijst dus niet dat 004_delete_account.sql klopt.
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-account-'));
const outFile = join(outDir, 'app.cjs');
const SESSION_KEY = 'sb-voorbeeld-auth-token';
const PHOTO_ERROR = {
  message: "Niet al je foto's konden verwijderd worden. Controleer je internet en probeer opnieuw.",
};
const ACCOUNT_ERROR = { message: "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw." };

let app;
let fake;

const supabase = {
  auth: {
    startAutoRefresh: () => undefined,
    stopAutoRefresh: () => undefined,
    getSession: async () => ({ data: { session: fake.userId === undefined ? null : { user: { id: fake.userId } } } }),
    signOut: async (options) => {
      fake.log.push(`signOut ${options.scope}`);
      if (fake.fail === 'signOut') throw new Error('x');
      return { error: null };
    },
  },
  rpc: async (...args) => {
    fake.log.push(`rpc ${args.join()}`);
    return { error: fake.fail === 'rpc' ? { message: 'x' } : null };
  },
  storage: {
    from: (bucket) => ({
      list: async (folder, { limit }) => {
        fake.log.push(`list ${bucket}/${folder}`);
        fake.onList();
        if (fake.fail === 'list') return { data: null, error: { message: 'x' } };
        return { data: fake.userId === undefined ? [] : fake.photos.slice(0, limit).map((name) => ({ name })), error: null };
      },
      remove: async (paths) => {
        fake.log.push(`remove ${paths.length}`);
        assert.ok(paths.every((path) => path.startsWith('user-1/')), 'alleen de eigen map');
        if (fake.fail === 'remove') return { data: null, error: { message: 'x' } };
        const removed = fake.fail === 'nothing removed' ? [] : paths.slice(0, fake.removesPerCall);
        fake.photos = fake.photos.filter((name) => !removed.includes(`user-1/${name}`));
        return { data: removed.map((name) => ({ name })), error: null };
      },
    }),
  },
};

const mocks = {
  'react-native': { AppState: { addEventListener: () => undefined }, Linking: {}, Platform: { OS: 'android' } },
  'expo-crypto': {},
  'expo-image-manipulator': {},
  'expo-image-picker': {},
  'expo-secure-store': {
    getItemAsync: async (key) => fake.store.get(key) ?? null,
    setItemAsync: async (key, value) => void fake.store.set(key, value),
    deleteItemAsync: async (key) => {
      if (fake.fail === 'store') throw new Error('x');
      fake.store.delete(key);
    },
  },
  '@supabase/supabase-js': {
    createClient: (_url, _key, options) => {
      // De tweede client, met tijdslimiet (N63), bewaart zelf geen sessie en gebruikt het token van de eerste.
      if (options.accessToken !== undefined) {
        assert.equal(options.auth, undefined, 'geen tweede sessie op het toestel');
        return { storage: supabase.storage };
      }
      assert.equal(options.auth.storageKey, SESSION_KEY, 'zelfde naam als de standaard van Supabase');
      return supabase;
    },
  },
};

before(async () => {
  globalThis.accountTestMocks = mocks;
  await build({
    stdin: { contents: `export { deleteAccount } from './src/services/accountService';`, resolveDir: root },
    outfile: outFile,
    bundle: true,
    inject: [join(root, 'tests/support/dutch.ts')],
    platform: 'node',
    format: 'cjs',
    logLevel: 'error',
    define: {
      'process.env.EXPO_PUBLIC_SUPABASE_URL': '"https://voorbeeld.supabase.co"',
      'process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY': '"anon"',
    },
    plugins: [
      {
        name: 'mocks',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^(react-native|expo-.*|@supabase\/supabase-js)$/ }, ({ path }) => ({ path, namespace: 'mock' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.accountTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  fake = {
    log: [],
    userId: 'user-1',
    photos: [],
    removesPerCall: 1000,
    fail: undefined,
    onList: () => undefined,
    store: new Map([
      [`${SESSION_KEY}.count`, '2'],
      [`${SESSION_KEY}.0`, 'a'],
      [`${SESSION_KEY}.1`, 'b'],
    ]),
  };
});

after(() => {
  delete globalThis.accountTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

const addPhotos = (count) => {
  fake.photos = Array.from({ length: count }, (_, index) => `foto-${index}.jpg`);
};
const accountCalls = () => fake.log.filter((entry) => entry.startsWith('rpc'));

test("AC3, AC4: eerst alle foto's, dan het account, dan de sessie, ook bij 250 foto's", async () => {
  addPhotos(250);
  await app.deleteAccount();
  const list = 'list photos/user-1';
  assert.deepEqual(fake.log, [
    list, 'remove 100', list, 'remove 100', list, 'remove 50', list, 'rpc delete_own_account', 'signOut local',
  ]);
  assert.deepEqual(fake.photos, []);
  assert.equal(fake.store.size, 0);
});

test("zonder foto's lukt verwijderen ook", async () => {
  await app.deleteAccount();
  assert.deepEqual(fake.log, ['list photos/user-1', 'rpc delete_own_account', 'signOut local']);
});

test('verwijdert Supabase maar een deel, dan volgt de rest', async () => {
  addPhotos(5);
  fake.removesPerCall = 2;
  await app.deleteAccount();
  assert.deepEqual(fake.photos, []);
  assert.equal(accountCalls().length, 1);
});

for (const fail of ['list', 'remove', 'nothing removed']) {
  test(`AC7: mislukt "${fail}", dan blijven het account en de sessie bestaan, en lukt opnieuw proberen`, async () => {
    addPhotos(3);
    fake.fail = fail;
    await assert.rejects(app.deleteAccount(), PHOTO_ERROR);
    assert.equal(accountCalls().length, 0);
    assert.equal(fake.store.size, 3);
    fake.fail = undefined;
    await app.deleteAccount();
    assert.deepEqual(fake.photos, []);
    assert.equal(accountCalls().length, 1);
  });
}

test("AC7: een lege lijst door een verlopen sessie telt niet als 'geen foto's' (review N22)", async () => {
  addPhotos(3);
  fake.onList = () => { fake.userId = undefined; };
  await assert.rejects(app.deleteAccount(), PHOTO_ERROR);
  assert.equal(accountCalls().length, 0);
});

test('AC7: zonder sessie bij de start gebeurt er niets', async () => {
  fake.userId = undefined;
  await assert.rejects(app.deleteAccount(), PHOTO_ERROR);
  assert.deepEqual(fake.log, []);
});

test('AC8: mislukt het account, dan blijft de sessie en lukt de tweede poging', async () => {
  addPhotos(1);
  fake.fail = 'rpc';
  await assert.rejects(app.deleteAccount(), ACCOUNT_ERROR);
  assert.equal(fake.store.size, 3);
  assert.equal(fake.log.includes('signOut local'), false);
  fake.fail = undefined;
  await app.deleteAccount();
  assert.equal(fake.store.size, 0);
});

test('is het account weg maar bleef het antwoord uit, dan beweert geen enkele fout dat het nog bestaat (review N34)', async () => {
  fake.fail = 'rpc';
  await assert.rejects(app.deleteAccount(), ACCOUNT_ERROR);
  // Opnieuw proberen zonder internet: nu mislukt de stap van de foto's.
  fake.fail = 'list';
  await assert.rejects(app.deleteAccount(), (error) => {
    assert.equal(error.message, PHOTO_ERROR.message);
    assert.doesNotMatch(error.message, /account bestaat/);
    return true;
  });
  assert.equal(accountCalls().length, 1);
});

test('BR-02: de opslag wordt gewist, ook als Supabase het uitloggen weigert', async () => {
  fake.fail = 'signOut';
  await app.deleteAccount();
  assert.equal(fake.store.size, 0);
});

test('is het account weg maar weigert het toestel te wissen, dan volgt geen fout', async () => {
  fake.fail = 'store';
  await app.deleteAccount();
  assert.equal(accountCalls().length, 1);
});
