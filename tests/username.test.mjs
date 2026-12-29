/**
 * Test voor Story_008: de gebruikersnaam wijzigen.
 * Uitvoeren: node --test tests/username.test.mjs
 *
 * Gebruikt de echte authService en store. Supabase is nagebootst. Dit bewijst dus niet dat de
 * database een andere gebruiker beschermt (AC6), alleen dat de app altijd het eigen id gebruikt.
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-username-'));
const outFile = join(outDir, 'app.cjs');
const LENGTH_ERROR = 'Je gebruikersnaam moet 3 tot 30 tekens lang zijn.';
const UPDATE_ERROR = 'Je gebruikersnaam kon niet aangepast worden. Controleer je internet en probeer opnieuw.';
const USER = { id: 'user-1', email: 'test@voorbeeld.be', username: 'Oud' };

let app;
let fake;

const supabaseConfig = { url: 'https://nep.supabase.co', anonKey: 'anon' };
/** De metadata gaat met een gewone aanvraag, zodat de bewaarde sessie ongemoeid blijft (review N75). */
const fakeFetch = async (url, { method, headers, body }) => {
  assert.equal(`${method} ${url}`, 'PUT https://nep.supabase.co/auth/v1/user');
  assert.equal(headers.Authorization, 'Bearer token-1');
  fake.log.push({ metadata: JSON.parse(body) });
  return fake.metadataError ? { ok: false } : { ok: true, json: async () => ({}) };
};

const supabase = {
  auth: {
    getSession: async () => ({ data: { session: fake.session } }),
    refreshSession: async () => {
      fake.log.push('login vernieuwd');
      return { error: null };
    },
    signUp: async (request) => {
      fake.log.push({ signUp: request.options.data.username });
      return { data: {}, error: null };
    },
  },
  from: (table) => ({
    update: (values) => ({
      eq: (column, id) => ({
        select: () => ({
          single: async () => {
            fake.log.push({ table, values, column, id });
            return { error: fake.error };
          },
        }),
      }),
    }),
  }),
};

const realFetch = globalThis.fetch;

before(async () => {
  globalThis.fetch = fakeFetch;
  globalThis.usernameTestMocks = { 'react-native': { Platform: { OS: 'android' } }, '../services/supabaseClient': { supabase, supabaseConfig }, './supabaseClient': { supabase, supabaseConfig } };
  await build({
    stdin: {
      contents: `export * from './src/services/authService'; export { useAuthStore } from './src/state/useAuthStore';`,
      resolveDir: root,
    },
    outfile: outFile,
    bundle: true,
    inject: [join(root, 'tests/support/dutch.ts')],
    platform: 'node',
    format: 'cjs',
    logLevel: 'error',
    plugins: [
      {
        name: 'mocks',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^(react-native|expo-.*|\.\/supabaseClient)$/ }, ({ path }) => ({ path, namespace: 'mock' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.usernameTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  fake = { log: [], session: { access_token: 'token-1', user: { id: USER.id } }, error: null, metadataError: null };
  app.useAuthStore.setState({ user: USER, isAuthenticated: true });
});

after(() => {
  globalThis.fetch = realFetch;
  delete globalThis.usernameTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

const save = (username) => app.useAuthStore.getState().updateUsername(username);
const shownName = () => app.useAuthStore.getState().user.username;

test('AC1, AC6: bewaart de naam zonder spaties, alleen bij het eigen id, en daarna in de metadata', async () => {
  await save('  Loic  ');
  assert.deepEqual(fake.log, [
    { table: 'profiles', values: { username: 'Loic' }, column: 'id', id: 'user-1' },
    { metadata: { data: { username: 'Loic' } } },
    'login vernieuwd',
  ]);
  assert.deepEqual(app.useAuthStore.getState().user, { ...USER, username: 'Loic' });
});

test('BR-27: precies 3 en precies 30 tekens mogen, en een emoji telt als één teken', async () => {
  for (const name of ['abc', 'a'.repeat(30), '🍺'.repeat(3), '🍺'.repeat(30)]) {
    await save(name);
    assert.equal(shownName(), name);
  }
});

test('AC3: een te korte of te lange naam gaat niet naar de database, ook niet bij registreren', async () => {
  for (const name of ['', '   ', 'ab', ' ab ', 'a'.repeat(31), '🍺🍺']) {
    await assert.rejects(save(name), { message: LENGTH_ERROR });
    await assert.rejects(app.register('a@b.be', 'wachtwoord', name), { message: LENGTH_ERROR });
  }
  assert.deepEqual(fake.log, []);
  assert.equal(shownName(), 'Oud');
});

test('AC3, AC4: fouten van de database worden vertaald en de oude naam blijft', async () => {
  const cases = [
    ['23505', 'Deze gebruikersnaam is al in gebruik.'],
    ['23514', LENGTH_ERROR],
    ['PGRST116', UPDATE_ERROR],
    ['', UPDATE_ERROR],
  ];
  for (const [code, message] of cases) {
    fake.log = [];
    fake.error = { code };
    await assert.rejects(save('Loic'), { message });
    assert.equal(shownName(), 'Oud');
    assert.equal(fake.log.filter((entry) => 'metadata' in entry).length, 0, 'de metadata blijft gelijk');
  }
});

test('zonder geldige sessie, zoals offline met een verlopen login, volgt de gewone fout', async () => {
  fake.session = null;
  await assert.rejects(save('Loic'), { message: UPDATE_ERROR });
  assert.deepEqual(fake.log, []);
});

test('mislukt alleen de metadata, dan is de naam toch gewijzigd', async () => {
  fake.metadataError = { message: 'fout' };
  await save('Loic');
  assert.equal(shownName(), 'Loic');
});
