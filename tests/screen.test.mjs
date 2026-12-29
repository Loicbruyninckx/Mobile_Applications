/**
 * Test voor Story_002 (review N13): met het toetsenbord open werkt de eerste tik op een knop in Screen.
 * Uitvoeren: node --test tests/screen.test.mjs
 *
 * React Native is nagebootst. De test bewijst dus alleen dat Screen de instelling doorgeeft, niet dat het
 * toetsenbord op een toestel goed werkt. Op web bestaat dit gedrag niet, dus Cypress kan het niet testen.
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-screen-'));
const outFile = join(outDir, 'app.cjs');

let app;
let scrollViews;

before(async () => {
  const passThrough = ({ children }) => children;
  globalThis.screenTestMocks = {
    'react-native': {
      Platform: { OS: 'android' },
      StyleSheet: { create: (styles) => styles },
      View: passThrough,
      ActivityIndicator: () => undefined,
      RefreshControl: () => undefined,
      ScrollView: (props) => {
        scrollViews.push(props);
        return props.children;
      },
    },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
  };
  await build({
    stdin: {
      contents: `
        import { createElement } from 'react';
        import { renderToStaticMarkup } from 'react-dom/server';
        import { Screen } from './src/components/primitives/Screen';
        export const render = (props) => renderToStaticMarkup(createElement(Screen, props, 'inhoud'));`,
      resolveDir: root,
    },
    outfile: outFile,
    bundle: true,
    inject: [join(root, 'tests/support/dutch.ts')],
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    logLevel: 'error',
    plugins: [
      {
        name: 'mocks',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react-native(-safe-area-context)?$/ }, ({ path }) => ({ path, namespace: 'mock' }));
          pluginBuild.onResolve({ filter: /^@expo\/vector-icons\/Ionicons$/ }, ({ path }) => ({ path, namespace: 'icons' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'icons' }, () => ({ contents: 'export default () => undefined;' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({
            contents: `module.exports = globalThis.screenTestMocks[${JSON.stringify(path)}];`,
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  scrollViews = [];
});

after(() => {
  delete globalThis.screenTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

test('N13: een scherm dat scrolt geeft de eerste tik door aan de knop, ook met het toetsenbord open', () => {
  assert.equal(app.render({}), 'inhoud');
  assert.equal(scrollViews.length, 1);
  assert.equal(scrollViews[0].keyboardShouldPersistTaps, 'handled');
});

test('een scherm dat niet scrolt heeft geen ScrollView en toont zijn inhoud', () => {
  assert.equal(app.render({ scrollable: false }), 'inhoud');
  assert.equal(scrollViews.length, 0);
});
