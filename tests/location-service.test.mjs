/**
 * Test voor Story_005: de locatie ophalen, bewaren bij een rating en openen op een kaart.
 * Uitvoeren: node --test tests/location-service.test.mjs
 *
 * Gebruikt de echte locationService en ratingService. expo-location, de foto-upload en Supabase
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-location-'));
const outFile = join(outDir, 'app.cjs');
const PLACE = { latitude: 50.8798, longitude: 4.7005 };
const RATING_ROW = { id: 'r1', user_id: 'user-1', beer_id: 'b1', score: 4, created_at: '2026-01-01T12:00:00Z' };
const never = () => new Promise(() => {});

let app;
let fake;

const Platform = { OS: 'android' };
const mocks = {
  'react-native': {
    Platform,
    Linking: {
      openURL: async (url) => {
        if (fake.mapFails) throw new Error('No Activity found');
        fake.opened = url;
      },
    },
  },
  'expo-network': { getNetworkStateAsync: async () => ({ isInternetReachable: true }) },
  'expo-location': {
    Accuracy: { Balanced: 3 },
    getForegroundPermissionsAsync: async () => fake.current(),
    requestForegroundPermissionsAsync: async () => {
      fake.log.push('permission');
      return { granted: fake.granted };
    },
    getCurrentPositionAsync: async (options) => {
      fake.log.push('position');
      fake.options = options;
      return fake.position();
    },
    reverseGeocodeAsync: async () => {
      fake.log.push('label');
      return fake.addresses();
    },
  },
  './photoService': {
    uploadPhoto: async () => 'user-1/uuid.jpg',
    removeUnusedPhoto: async () => {},
    getSignedPhotoUrls: async () => new Map(),
  },
  './authService': { getCurrentUserId: async () => 'user-1' },
  './supabaseClient': {
    supabase: {
      from: () => ({
        insert: (row) => {
          fake.inserted = row;
          return { select: () => ({ single: async () => ({ data: { ...RATING_ROW, ...row }, error: null }) }) };
        },
      }),
    },
  },
};

const ratingInput = (extra = {}) => ({
  beer: { kind: 'existing', beer: { id: 'b1' } },
  score: 4,
  groupIds: [],
  photoUri: 'file:///foto.jpg',
  location: { ...PLACE, label: 'Leuven' },
  ...extra,
});

before(async () => {
  globalThis.locationTestMocks = mocks;
  await build({
    stdin: {
      contents: `export * from './src/services/locationService'; export * from './src/services/ratingService'; export * from './src/services/rowParsers';`,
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
          pluginBuild.onResolve({ filter: /^(react-native|expo-location|expo-network|\.\/(photoService|authService|supabaseClient))$/ }, ({ path }) => ({
            path,
            namespace: 'mock',
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.locationTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  Platform.OS = 'android';
  fake = {
    log: [],
    granted: true,
    current: () => ({ granted: true }),
    position: () => ({ coords: { ...PLACE, accuracy: 100 } }),
    addresses: () => [{ city: 'Leuven', district: 'Heverlee' }],
  };
});

after(() => {
  delete globalThis.locationTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

test('AC1: nakijken of het al mag, vraagt zelf niets en gooit geen fout', async () => {
  assert.equal(await app.hasLocationPermission(), true);
  fake.current = () => ({ granted: false });
  assert.equal(await app.hasLocationPermission(), false);
  fake.current = () => {
    throw new Error('navigator.permissions API is not available');
  };
  assert.equal(await app.hasLocationPermission(), false);
  assert.deepEqual(fake.log, []);
});

test('AC2, BR-13: vraagt toestemming en haalt één keer de plek en de plaatsnaam op, met gemiddelde nauwkeurigheid', async () => {
  assert.deepEqual(await app.requestLocation(), { kind: 'found', location: { ...PLACE, label: 'Leuven' } });
  assert.deepEqual(fake.log, ['permission', 'position', 'label']);
  assert.equal(fake.options.accuracy, 3);
  assert.equal(fake.options.mayShowUserSettingsDialog, false);
});

test('AC5: bij weigering wordt er geen plek opgehaald', async () => {
  fake.granted = false;
  assert.deepEqual(await app.requestLocation(), { kind: 'denied' });
  assert.deepEqual(fake.log, ['permission']);
});

test('AC5: gps uit geeft "unavailable", geen fout', async () => {
  fake.position = () => {
    throw new Error('Current location is unavailable');
  };
  assert.deepEqual(await app.requestLocation(), { kind: 'unavailable' });
});

test('AC5, AC7: een plek of plaatsnaam die uitblijft, houdt de gebruiker niet tegen', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const requestAndWait = async () => {
    const result = app.requestLocation();
    await new Promise((resolve) => setImmediate(resolve));
    t.mock.timers.tick(10_000);
    return result;
  };
  fake.addresses = never;
  assert.deepEqual(await requestAndWait(), { kind: 'found', location: { ...PLACE, label: undefined } });
  fake.position = never;
  assert.deepEqual(await requestAndWait(), { kind: 'unavailable' });
});

test('AC7: zonder plaatsnaam blijven de coördinaten, een lange naam wordt 120 tekens', async () => {
  const labelFor = async (addresses) => {
    fake.addresses = addresses;
    return (await app.requestLocation()).location.label;
  };
  assert.equal(await labelFor(() => []), undefined);
  assert.equal(await labelFor(() => [{ city: null, district: null, subregion: null }]), undefined);
  assert.equal(await labelFor(() => { throw new Error('geen internet'); }), undefined);
  assert.equal(await labelFor(() => [{ city: null, district: 'Heverlee' }]), 'Heverlee');
  assert.equal((await labelFor(() => [{ city: 'x'.repeat(200) }])).length, 120);
});

test('Web: de browser vraagt zelf toestemming, zonder oude plek uit de cache en met een time-out', async () => {
  Platform.OS = 'web';
  assert.deepEqual(await app.requestLocation(), { kind: 'found', location: { ...PLACE, label: undefined } });
  assert.deepEqual(fake.log, ['position']);
  assert.equal(fake.options.maximumAge, 0);
  assert.equal(fake.options.timeout, 10_000);

  for (const [code, kind] of [[1, 'denied'], [2, 'unavailable'], [3, 'unavailable']]) {
    fake.position = () => Promise.reject({ code });
    assert.deepEqual(await app.requestLocation(), { kind });
  }
});

test('AC6: "Open in kaart" opent de juiste plek, of geeft een Nederlandse fout', async () => {
  await app.openInMap({ latitude: -33.5, longitude: -70.25 });
  assert.equal(fake.opened, 'https://www.google.com/maps/search/?api=1&query=-33.5,-70.25');
  fake.mapFails = true;
  await assert.rejects(app.openInMap(PLACE), { message: 'De kaart kon niet geopend worden.' });
});

test('AC2, BR-14: de locatie gaat mee met de foto, en zonder foto niet', async () => {
  const rating = await app.addRating(ratingInput());
  assert.equal(fake.inserted.latitude, PLACE.latitude);
  assert.equal(fake.inserted.longitude, PLACE.longitude);
  assert.equal(fake.inserted.location_label, 'Leuven');
  assert.deepEqual(rating.location, { ...PLACE, label: 'Leuven' });

  await app.addRating(ratingInput({ photoUri: undefined }));
  assert.equal(fake.inserted.latitude, undefined);
  assert.equal(fake.inserted.longitude, undefined);
  assert.equal(fake.inserted.location_label, undefined);
});

test('AC9: een oude rating heeft geen locatie, en de evenaar (0) telt wel als plek', () => {
  assert.equal(app.toRating(RATING_ROW).location, undefined);
  assert.equal(app.toRating({ ...RATING_ROW, latitude: null, longitude: null, location_label: null }).location, undefined);
  assert.deepEqual(app.toRating({ ...RATING_ROW, latitude: 0, longitude: 0 }).location, { latitude: 0, longitude: 0, label: undefined });
});
