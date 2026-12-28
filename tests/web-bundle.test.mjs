/**
 * Bewaakt defect T4: hoogstens één Expo-pakket in de webbundel mag `registerWebModule` gebruiken.
 * Uitvoeren: node --test tests/web-bundle.test.mjs
 *
 * Expo bewaart zo een module onder de naam van haar klasse. In een gewone webexport zijn die namen verkleind en kunnen
 * twee pakketten dezelfde naam krijgen. Het tweede krijgt dan stil de module van het eerste. De ontwikkelserver toont dat niet.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const filesIn = (folder) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));

/** De pakketten die de schermen laden, met dezelfde keuze tussen `.web.ts` en `.ts` als Metro. */
async function packagesOf(platform) {
  const { metafile } = await build({
    entryPoints: filesIn('app').filter((path) => /\.tsx?$/.test(path)),
    bundle: true,
    write: false,
    metafile: true,
    outdir: join(root, 'niet-geschreven'),
    packages: 'external',
    format: 'esm',
    jsx: 'automatic',
    logLevel: 'error',
    resolveExtensions: [`.${platform}.tsx`, `.${platform}.ts`, '.tsx', '.ts', '.js', '.json'],
  });
  const imports = Object.values(metafile.outputs).flatMap((output) => output.imports);
  return new Set(imports.filter((item) => item.external).map(({ path }) => path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/')));
}

/** Voegt ook de pakketten toe die deze pakketten zelf nodig hebben. */
function withDependencies(names) {
  const found = new Set();
  const visit = (name) => {
    const file = join(root, 'node_modules', name, 'package.json');
    if (found.has(name) || !existsSync(file)) return;
    found.add(name);
    Object.keys(JSON.parse(readFileSync(file, 'utf8')).dependencies ?? {}).forEach(visit);
  };
  names.forEach(visit);
  return [...found];
}

/** expo-modules-core bevat de functie zelf en registreert niets. */
const registersWebModule = (name) =>
  name !== 'expo-modules-core' &&
  filesIn(join('node_modules', name)).some((path) => /\.web\.[jt]sx?$/.test(path) && /\bregisterWebModule\s*(<[^(]*>)?\(/.test(readFileSync(path, 'utf8')));

const expoPackages = (names) => withDependencies(names).filter((name) => name.startsWith('expo') || name.startsWith('@expo/'));

test('T4: op web gebruikt alleen expo-network registerWebModule, dus er kan geen naam botsen', async () => {
  const names = await packagesOf('web');
  assert.ok(names.has('expo-network') && names.has('expo-image-picker'), 'de test ziet de pakketten van de app');
  assert.ok(!names.has('expo-image-manipulator'), 'expo-image-manipulator hoort alleen in photoJpeg.ts, voor Android');
  assert.deepEqual(expoPackages(names).filter(registersWebModule), ['expo-network']);
});

test('T4: op Android zit expo-image-manipulator er wel in, en de controle herkent dat pakket', async () => {
  assert.ok((await packagesOf('android')).has('expo-image-manipulator'));
  assert.ok(registersWebModule('expo-image-manipulator'), 'anders ziet de vorige test een botsing niet');
});
