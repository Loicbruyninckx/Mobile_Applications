/**
 * Test voor Story_006: de QR-tekst van een groep, joinen met een gescande code en de cameratoestemming.
 * Uitvoeren: node --test tests/group-qr.test.mjs
 *
 * Gebruikt de echte groupService en cameraService. expo-camera en Supabase zijn nagebootst.
 * Dit bewijst dus niet dat het scannen op een echt toestel werkt.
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-group-qr-'));
const outFile = join(outDir, 'app.cjs');
const GROUP_ROW = {
  id: 'groep-a',
  name: 'Alfa',
  invite_code: 'ABC234',
  created_by: 'user-1',
  created_at: '2026-01-01T12:00:00Z',
};

let app;
let fake;

/** Zoekt eerst een lidmaatschap (met `group_members`) en leest na het joinen de groep zelf. */
function selectGroups(columns) {
  const query = {
    eq: () => query,
    order: async () => {
      fake.groupRequests += 1;
      return fake.groupsResult;
    },
    maybeSingle: async () => {
      fake.groupRequests += 1;
      // Zonder login verbergt de database elke groep, zonder fout.
      const isVisible = fake.hasSession && fake.groupExists && (!columns.includes('group_members') || fake.isMember);
      return { data: isVisible ? GROUP_ROW : null, error: null };
    },
  };
  return query;
}

const mocks = {
  'react-native': { Platform: { OS: 'android' } },
  // Sinds Story_016 laadt deze code ook photoService. De test gebruikt geen foto's.
  'expo-crypto': {},
  'expo-image-manipulator': {},
  'expo-image-picker': {},
  'expo-camera': { Camera: { requestCameraPermissionsAsync: async () => fake.permission() } },
  './supabaseClient': {
    supabase: {
      auth: { getSession: async () => ({ data: { session: fake.hasSession ? { user: { id: 'user-1' } } : null } }) },
      from: () => ({ select: selectGroups }),
      rpc: async (name, args) => {
        fake.rpcCalls.push([name, args]);
        return fake.rpcResult;
      },
    },
  },
};

before(async () => {
  globalThis.groupQrTestMocks = mocks;
  await build({
    stdin: {
      contents: `export * from './src/services/groupService'; export * from './src/services/cameraService';`,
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
          pluginBuild.onResolve({ filter: /^(react-native|expo-.*|\.\/supabaseClient)$/ }, ({ path }) => ({
            path,
            namespace: 'mock',
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.groupQrTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  fake = {
    isMember: false,
    hasSession: true,
    groupExists: true,
    groupRequests: 0,
    groupsResult: { data: [{ ...GROUP_ROW, group_members: [{ count: 2 }] }], error: null },
    rpcCalls: [],
    rpcResult: { data: 'groep-a', error: null },
    permission: async () => ({ granted: true, canAskAgain: true }),
  };
});

after(() => rmSync(outDir, { recursive: true, force: true }));

test('AC1: de scanner herkent de QR-tekst die de app zelf maakt', () => {
  assert.equal(app.toGroupQrText('ABC234'), 'BIERAPP:ABC234');
  assert.equal(app.parseGroupQrText(app.toGroupQrText('ABC234')), 'ABC234');
});

test('AC5, BR-19: andere tekst is geen groepscode', () => {
  const foreign = [
    '',
    'ABC234',
    'https://www.ucll.be',
    'BIERAPP:',
    'BIERAPP:ABC23',
    'BIERAPP:ABC2345',
    'BIERAPP:abc234',
    'bierapp:ABC234',
    'BIERAPP: ABC234',
    'BIERAPP:ABC-34',
    ' BIERAPP:ABC234',
    'BIERAPP:ABC234 ',
    'BIERAPP:ABC234\n',
    'x\nBIERAPP:ABC234',
    'https://voorbeeld.be/BIERAPP:ABC234',
  ];
  for (const text of foreign) {
    assert.equal(app.parseGroupQrText(text), undefined, JSON.stringify(text));
  }
});

test('AC3: een geldige code maakt je lid', async () => {
  assert.deepEqual(await app.joinGroupByCode('ABC234'), { groupId: 'groep-a', groupName: 'Alfa', alreadyMember: false });
  assert.deepEqual(fake.rpcCalls, [['join_group_by_code', { code: 'ABC234' }]]);
});

test('AC6: een onbekende code geeft een melding die ook na een scan klopt', async () => {
  fake.rpcResult = { data: null, error: { code: 'P0002' } };
  await assert.rejects(app.joinGroupByCode('XXXXXX'), {
    message: 'Deze code bestaat niet. Controleer de code en probeer opnieuw.',
  });
});

test('AC6: wie al lid is, wordt niet opnieuw toegevoegd', async () => {
  fake.isMember = true;
  assert.equal((await app.joinGroupByCode('ABC234')).alreadyMember, true);
  assert.deepEqual(fake.rpcCalls, []);
});

test('AC8: toestemming gegeven, geweigerd, definitief geweigerd en mislukt', async () => {
  assert.deepEqual(await app.requestCameraAccess(), { kind: 'granted' });
  fake.permission = async () => ({ granted: false, canAskAgain: true });
  assert.deepEqual(await app.requestCameraAccess(), { kind: 'denied', canAskAgain: true });
  fake.permission = async () => ({ granted: false, canAskAgain: false });
  assert.deepEqual(await app.requestCameraAccess(), { kind: 'denied', canAskAgain: false });
  fake.permission = async () => {
    throw new Error('Geen activiteit');
  };
  assert.deepEqual(await app.requestCameraAccess(), { kind: 'denied', canAskAgain: true });
});

test('review N22: de groepen laden met een sessie, en een lege lijst blijft dan een lege lijst', async () => {
  const [group] = await app.getMyGroups();
  assert.deepEqual([group.name, group.memberCount], ['Alfa', 2]);
  fake.groupsResult = { data: [], error: null };
  assert.deepEqual(await app.getMyGroups(), []);
});

test('review N22: zonder sessie volgt een fout en geen lege lijst, en er vertrekt geen aanvraag', async () => {
  fake.hasSession = false;
  fake.groupsResult = { data: [], error: null };
  await assert.rejects(app.getMyGroups(), { message: 'Je groepen konden niet geladen worden.' });
  assert.equal(fake.groupRequests, 0);
});

test('review N35: een groep openen met een sessie, en een groep die niet bestaat', async () => {
  assert.equal((await app.getGroup('groep-a')).name, 'Alfa');
  fake.groupExists = false;
  await assert.rejects(app.getGroup('groep-b'), { message: 'Deze groep bestaat niet of je bent er geen lid van.' });
});

test('review N35: zonder sessie zegt een groep openen niet dat ze niet bestaat, en er vertrekt geen aanvraag', async () => {
  fake.hasSession = false;
  await assert.rejects(app.getGroup('groep-a'), { message: 'De groep kon niet geladen worden.' });
  assert.equal(fake.groupRequests, 0);
});
