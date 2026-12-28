/**
 * Test voor punt 15 van de volledige test: bieren en cafés met leestekens in de naam zoeken en terugvinden.
 * Uitvoeren: node --test tests/beer-search.test.mjs
 *
 * Gebruikt de echte ratingService en de echte Supabase-client. De server is nagebootst: die leest de filters
 * zoals PostgREST ze leest. Dit bewijst dus niet dat de echte database hetzelfde antwoordt.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-beer-search-'));
const outFile = join(outDir, 'app.cjs');

let app;
let tables;
let hasSession;
let requests;

/** Eén voorwaarde uit `or=(...)`: kolom, `ilike` en een waarde, met of zonder aanhalingstekens. */
const CONDITION = /(\w+)\.ilike\.(?:"((?:[^"\\]|\\.)*)"|([^,()"]*))(?:,|$)/y;

/** Leest `or=(...)` zoals PostgREST. Gooit een fout als er iets overblijft, zoals bij een losse komma. */
function parseOr(value) {
  const inner = value.slice(1, -1);
  const conditions = [];
  CONDITION.lastIndex = 0;
  while (CONDITION.lastIndex < inner.length) {
    const match = CONDITION.exec(inner);
    assert.ok(match, `ongeldige filter: ${value}`);
    conditions.push({ column: match[1], pattern: match[2] !== undefined ? match[2].replace(/\\(.)/g, '$1') : match[3] });
  }
  return conditions;
}

/** Vergelijkt zoals `ilike` in Postgres. PostgREST maakt van elke `*` eerst een `%`. */
function ilike(text, pattern) {
  const source = pattern.replaceAll('*', '%').replace(/\\(.)|[\s\S]/g, (char, escaped) => {
    if (escaped === undefined && char === '%') return '[\\s\\S]*';
    if (escaped === undefined && char === '_') return '[\\s\\S]';
    return (escaped ?? char).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return new RegExp(`^${source}$`, 'i').test(text ?? '');
}

const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** De nagebootste server: zoeken, en weigeren wat al bestaat, zoals de unieke index. */
async function fakeFetch(input, init) {
  requests += 1;
  const url = new URL(input);
  const table = url.pathname.split('/').pop();
  const second = table === 'beers' ? 'brewery' : 'city';
  const key = (row) => `${row.name}|${row[second] ?? ''}`.toLowerCase();
  if (init.method === 'POST') {
    const row = JSON.parse(init.body);
    if (tables[table].some((existing) => key(existing) === key(row))) return answer(409, { code: '23505', message: 'x' });
    return answer(201, { ...row, id: 'nieuw' });
  }
  const or = url.searchParams.get('or');
  const name = url.searchParams.get('name');
  const conditions = or !== null ? parseOr(or) : [{ column: 'name', pattern: name.replace(/^ilike\./, '') }];
  return answer(200, tables[table].filter((row) => conditions.some(({ column, pattern }) => ilike(row[column], pattern))));
}

const mocks = {
  './authService': {
    getCurrentUserId: async () => {
      if (!hasSession) throw new Error('Je bent niet ingelogd.');
      return 'user-1';
    },
  },
  './networkService': {},
  './photoService': {},
  './supabaseClient': {
    supabase: createClient('https://voorbeeld.supabase.co', 'anon', {
      global: { fetch: fakeFetch },
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  },
};

before(async () => {
  globalThis.beerSearchTestMocks = mocks;
  await build({
    entryPoints: [join(root, 'src/services/ratingService.ts')],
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
          pluginBuild.onResolve({ filter: /^\.\/(auth|network|photo)Service$|^\.\/supabaseClient$/ }, ({ path }) => ({
            path,
            namespace: 'mock',
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.beerSearchTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  hasSession = true;
  requests = 0;
  tables = {
    beers: [
      { id: 'gewoon', name: 'Duvel', brewery: 'Moortgat' },
      { id: 'andere', name: 'Duvel 6x66', brewery: 'Moortgat' },
    ],
    cafes: [{ id: 'gewoon', name: 'De Kroeg', city: 'Leuven' }],
  };
});

after(() => {
  delete globalThis.beerSearchTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

const ids = (items) => items.map((item) => item.id);
const NAMES = ['Duvel 6,66', 'Bush (Prestige)', 'De "Zotte"', '100% Lambiek', 'Bier_1', 'Rug\\zak', "'t Smisje", 'Hop & Co. #1+'];

for (const name of NAMES) {
  test(`bier: "${name}" is te zoeken, en opnieuw toevoegen geeft het bestaande bier`, async () => {
    tables.beers.push({ id: 'gezocht', name, brewery: 'Test, (B)' });
    assert.deepEqual(ids(await app.searchBeers(name)), ['gezocht']);
    assert.deepEqual(ids(await app.searchBeers(`  ${name.toLowerCase()} `)), ['gezocht']);
    assert.equal((await app.createBeer({ name: name.toUpperCase(), brewery: 'test, (b)' })).id, 'gezocht');
  });

  test(`café: "${name}" is te zoeken, en opnieuw toevoegen geeft het bestaande café`, async () => {
    tables.cafes.push({ id: 'gezocht', name, city: "'s-Hertogenbosch" });
    assert.deepEqual(ids(await app.searchCafes(name)), ['gezocht']);
    assert.equal((await app.createCafe({ name, city: "'s-hertogenbosch" })).id, 'gezocht');
  });
}

test('gewoon zoeken op een deel van de naam, de brouwerij of de stad blijft werken', async () => {
  assert.deepEqual(ids(await app.searchBeers('duv')), ['gewoon', 'andere']);
  assert.deepEqual(ids(await app.searchBeers('moort')), ['gewoon', 'andere']);
  assert.deepEqual(ids(await app.searchCafes('leuv')), ['gewoon']);
});

test('een sterretje vindt het bier, en kiest bij opnieuw toevoegen niet het verkeerde', async () => {
  tables.beers.push({ id: 'ruimer', name: 'Ster en meer', brewery: 'B' }, { id: 'gezocht', name: 'Ster*', brewery: 'B' });
  assert.ok(ids(await app.searchBeers('Ster*')).includes('gezocht'));
  assert.equal((await app.createBeer({ name: 'Ster*', brewery: 'B' })).id, 'gezocht');
});

test('te korte tekst en alleen sterretjes zoeken niets', async () => {
  for (const term of ['', ' ', 'a', ' a ', '**', '*a*']) assert.deepEqual(await app.searchBeers(term), []);
});

test('een bier dat nog niet bestaat, wordt gewoon toegevoegd', async () => {
  const beer = await app.createBeer({ name: ' Nieuw, bier ' });
  assert.deepEqual([beer.id, beer.name], ['nieuw', 'Nieuw, bier']);
});

test('review N35: zonder sessie geeft zoeken een fout en geen lege lijst, en er vertrekt geen aanvraag', async () => {
  hasSession = false;
  const error = { message: 'Zoeken mislukt. Controleer je internetverbinding.' };
  await assert.rejects(app.searchBeers('duvel'), error);
  await assert.rejects(app.searchCafes('kroeg'), error);
  assert.equal(requests, 0);
});
