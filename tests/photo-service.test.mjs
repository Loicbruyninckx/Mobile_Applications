/**
 * Test voor Story_003 en Story_004: een foto kiezen, maken, verkleinen en uploaden op Android.
 * Uitvoeren: node --test tests/photo-service.test.mjs
 *
 * Gebruikt de echte photoService en ratingService. De camera, de galerij, de manipulator en Supabase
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-photo-'));
const outFile = join(outDir, 'app.cjs');
const realFetch = globalThis.fetch;
const RATING_ROW = { id: 'r1', user_id: 'user-1', beer_id: 'b1', score: 4, created_at: '2026-01-01T12:00:00Z' };

let app;
let fake;

/** Een tabel van Supabase die elke insert noteert en het ingestelde antwoord geeft. */
function fakeTable(table) {
  const answer = () => ({ data: RATING_ROW, error: fake.fail === table ? { code: 'x' } : null });
  return {
    insert: (row) => {
      fake.log.push(`insert ${table}`);
      fake.inserted[table] = row;
      return { select: () => ({ single: async () => answer() }), then: (resolve) => resolve(answer()) };
    },
  };
}

const supabase = {
  auth: { getSession: async () => ({ data: { session: { user: { id: 'user-1' } } } }) },
  from: fakeTable,
  storage: {
    from: (bucket) => ({
      upload: async (path, body, options) => {
        fake.log.push('upload');
        fake.uploaded = { bucket, path, body, options };
        return { error: fake.fail === 'upload' ? { message: 'x' } : null };
      },
      remove: async (paths) => {
        fake.log.push('remove');
        fake.removed = paths;
        return { error: null };
      },
    }),
  },
};

const picker = {
  requestCameraPermissionsAsync: async () => {
    fake.log.push('permission');
    return fake.permission;
  },
  launchCameraAsync: async () => {
    fake.log.push('camera');
    return fake.pick();
  },
  launchImageLibraryAsync: async () => {
    fake.log.push('gallery');
    return fake.pick();
  },
};

const ImageManipulator = {
  manipulate: () => {
    let width = fake.photoWidth;
    const context = {
      resize: (size) => {
        width = size.width;
        return context;
      },
      renderAsync: async () => {
        if (fake.fail === 'open') throw new Error('Could not load the image');
        const rendered = width;
        return {
          width: rendered,
          saveAsync: async (options) => {
            fake.saved = { width: rendered, ...options };
            return { uri: 'file:///klein.jpg' };
          },
        };
      },
    };
    return context;
  },
};

const mocks = {
  'react-native': { Platform: { OS: 'android' }, Linking: { openSettings: async () => fake.log.push('settings') } },
  'expo-crypto': { randomUUID: () => 'uuid' },
  'expo-image-manipulator': { ImageManipulator, SaveFormat: { JPEG: 'jpeg' } },
  'expo-image-picker': picker,
  'expo-network': { getNetworkStateAsync: async () => fake.network() },
  './supabaseClient': { supabase },
};

const ratingInput = (extra = {}) => ({
  beer: { kind: 'existing', beer: { id: 'b1' } },
  score: 4,
  groupIds: ['g1'],
  photoUri: 'file:///groot.jpg',
  ...extra,
});

before(async () => {
  globalThis.photoTestMocks = mocks;
  globalThis.fetch = async (uri) => new Response(`inhoud van ${uri}`);
  await build({
    stdin: {
      contents: `export * from './src/services/photoService'; export * from './src/services/ratingService'; export { translate } from './src/i18n';`,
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
            contents: `module.exports = globalThis.photoTestMocks[${JSON.stringify(path)}];`,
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
    inserted: {},
    photoWidth: 4000,
    permission: { granted: true, canAskAgain: true },
    network: () => ({ isInternetReachable: true }),
    pick: () => ({ canceled: false, assets: [{ uri: 'file:///groot.jpg' }] }),
  };
});

after(() => {
  globalThis.fetch = realFetch;
  delete globalThis.photoTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

test('Story_004 AC1: na toestemming opent de camera en komt de foto terug', async () => {
  assert.equal(app.canTakePhoto, true);
  assert.deepEqual(await app.takePhoto(), { kind: 'picked', uri: 'file:///groot.jpg' });
  assert.deepEqual(fake.log, ['permission', 'camera']);
});

test('Story_004 AC3: bij weigering opent de camera niet en zegt het resultaat of vragen nog kan', async () => {
  for (const canAskAgain of [true, false]) {
    fake.permission = { granted: false, canAskAgain };
    const result = await app.takePhoto();
    assert.equal(result.kind, 'denied');
    assert.equal(result.canAskAgain, canAskAgain);
    assert.match(app.translate('photo.cameraDenied'), /Geen toegang tot je camera/);
  }
  assert.ok(!fake.log.includes('camera'));
});

test('Story_003 BR-11: de galerij vraagt geen toestemming', async () => {
  assert.equal((await app.pickPhotoFromGallery()).kind, 'picked');
  assert.deepEqual(fake.log, ['gallery']);
});

test('Story_003 AC7, Story_004 AC4: annuleren is geen fout, een kapotte kiezer geeft Nederlandse tekst', async () => {
  fake.pick = () => ({ canceled: true, assets: null });
  assert.deepEqual(await app.takePhoto(), { kind: 'canceled' });
  assert.deepEqual(await app.pickPhotoFromGallery(), { kind: 'canceled' });
  fake.pick = () => {
    throw new Error('Failed to pick media');
  };
  await assert.rejects(app.takePhoto(), { message: 'Deze foto kon niet geopend worden. Kies een andere foto.' });
  await assert.rejects(app.pickPhotoFromGallery(), { message: 'Deze foto kon niet geopend worden. Kies een andere foto.' });
});

test('Story_003 AC1, AC5: verkleint tot 1280 breed, bewaart als JPEG en uploadt in de eigen map', async () => {
  assert.equal(await app.uploadPhoto('file:///groot.jpg'), 'user-1/uuid.jpg');
  assert.deepEqual(fake.saved, { width: 1280, compress: 0.7, format: 'jpeg' });
  assert.equal(fake.uploaded.bucket, 'photos');
  assert.equal(fake.uploaded.path, 'user-1/uuid.jpg');
  assert.deepEqual(fake.uploaded.options, { contentType: 'image/jpeg' });
  assert.equal(Buffer.from(fake.uploaded.body).toString(), 'inhoud van file:///klein.jpg');
});

test('Story_003: een smalle foto wordt niet vergroot', async () => {
  fake.photoWidth = 800;
  await app.uploadPhoto('file:///smal.jpg');
  assert.equal(fake.saved.width, 800);
});

test('Story_003 AC1: eerst uploaden, dan de rating met het pad, dan delen', async () => {
  await app.addRating(ratingInput());
  assert.deepEqual(fake.log, ['upload', 'insert ratings', 'insert rating_shares']);
  assert.equal(fake.inserted.ratings.photo_url, 'user-1/uuid.jpg');
});

test('Story_003 BR-07: zonder foto is er geen upload', async () => {
  await app.addRating(ratingInput({ photoUri: undefined }));
  assert.deepEqual(fake.log, ['insert ratings', 'insert rating_shares']);
  assert.equal(fake.inserted.ratings.photo_url, undefined);
});

test('Story_003 AC8: mislukt het openen of uploaden, dan wordt er niets bewaard', async () => {
  fake.fail = 'upload';
  await assert.rejects(app.addRating(ratingInput()), /niet geüpload/);
  assert.deepEqual(fake.log, ['upload']);

  fake.log = [];
  fake.fail = 'open';
  await assert.rejects(app.addRating(ratingInput()), { message: 'Deze foto kon niet geopend worden. Kies een andere foto.' });
  assert.deepEqual(fake.log, []);
});

test('Story_003 AC9: mislukt het bier of de rating, dan verdwijnt de foto weer', async () => {
  fake.fail = 'ratings';
  await assert.rejects(app.addRating(ratingInput()), /Rating opslaan mislukt/);
  assert.deepEqual(fake.removed, ['user-1/uuid.jpg']);

  fake.removed = undefined;
  fake.fail = 'beers';
  await assert.rejects(app.addRating(ratingInput({ beer: { kind: 'new', beer: { name: 'Nieuw' } } })), /Bier toevoegen mislukt/);
  assert.deepEqual(fake.removed, ['user-1/uuid.jpg']);
});

test('Story_003: mislukt alleen het delen, dan blijft de foto bestaan', async () => {
  fake.fail = 'rating_shares';
  await assert.rejects(app.addRating(ratingInput()), { name: 'RatingShareError' });
  assert.ok(!fake.log.includes('remove'));
});

const OFFLINE = () => ({ isInternetReachable: false });
const OFFLINE_ERROR = /Geen internet\. Je rating is niet gepost, maar alles staat er nog/;

test('Story_007 AC4: posten zonder internet geeft de offline melding, ongeacht welke stap mislukt', async () => {
  for (const step of ['upload', 'ratings']) {
    fake.log = [];
    fake.fail = step;
    fake.network = OFFLINE;
    await assert.rejects(app.addRating(ratingInput()), OFFLINE_ERROR);
    assert.ok(fake.log.filter((entry) => entry === 'upload').length === 1, 'geen automatische nieuwe poging (AC6)');
  }
});

test('Story_007: met internet of met een onbekende status blijft de gewone fout', async () => {
  fake.fail = 'upload';
  const unknown = [
    () => ({ isInternetReachable: true }),
    () => ({}),
    () => {
      throw new Error('onbekend');
    },
  ];
  for (const network of unknown) {
    fake.network = network;
    await assert.rejects(app.addRating(ratingInput()), /Je foto kon niet geüpload worden/);
  }
});

test('Story_007 AC5: is de rating bewaard maar niet gedeeld, dan zegt de app niet dat ze niet gepost is', async () => {
  fake.fail = 'rating_shares';
  fake.network = OFFLINE;
  await assert.rejects(app.addRating(ratingInput()), app.RatingShareError);
});

test('Story_007: een onleesbare foto houdt haar eigen fout, ook zonder internet', async () => {
  fake.fail = 'open';
  fake.network = OFFLINE;
  await assert.rejects(app.addRating(ratingInput()), /Deze foto kon niet geopend worden/);
});
