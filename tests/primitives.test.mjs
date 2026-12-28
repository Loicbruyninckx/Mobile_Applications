/**
 * Test voor Story_011: Row, Stack en Menu werken nog zoals voorheen, en klikbare basiscomponenten hebben een label en rol.
 * Uitvoeren: node --test tests/primitives.test.mjs
 *
 * React Native is nagebootst: elk element wordt bewaard met zijn props. Zo zijn ook de componenten te testen
 * die op geen enkel scherm staan.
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
const outDir = mkdtempSync(join(tmpdir(), 'bierapp-primitives-'));
const outFile = join(outDir, 'app.cjs');
const GAPS = { none: undefined, sm: 8, md: 16, lg: 24 };
const PADDINGS = { none: undefined, sm: 8, md: 16, lg: 20 };

let app;
let views;
let pressables;

/** Voegt een stijl uit React Native samen, zoals het toestel dat doet: de laatste wint. */
const flatten = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

before(async () => {
  const recordView = (props) => {
    views.push(props);
    return props.children;
  };
  globalThis.primitivesTestMocks = {
    Platform: { OS: 'android' },
    AccessibilityInfo: {},
    findNodeHandle: () => undefined,
    StyleSheet: { create: (styles) => styles },
    Text: ({ children }) => children,
    View: recordView,
    ScrollView: (props) => recordView({ ...props, style: props.contentContainerStyle }),
    Pressable: (props) => {
      pressables.push(props);
      return props.children;
    },
  };
  await build({
    stdin: {
      contents: `
        import { createElement } from 'react';
        import { renderToStaticMarkup } from 'react-dom/server';
        import { Card } from './src/components/primitives/Card';
        import { Checkbox } from './src/components/primitives/Checkbox';
        import { Menu } from './src/components/primitives/Menu';
        import { Radio } from './src/components/primitives/Radio';
        import { Row } from './src/components/primitives/Row';
        import { Stack } from './src/components/primitives/Stack';
        import { Tag } from './src/components/primitives/Tag';
        const components = { Card, Checkbox, Menu, Radio, Row, Stack, Tag };
        export const render = (name, props) => renderToStaticMarkup(createElement(components[name], props));`,
      resolveDir: root,
    },
    outfile: outFile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    logLevel: 'error',
    plugins: [
      {
        name: 'mocks',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /^react-native$/ }, ({ path }) => ({ path, namespace: 'mock' }));
          // De iconen laden een lettertype, en dat kan niet in Node.
          pluginBuild.onResolve({ filter: /^@expo\/vector-icons\/Ionicons$/ }, ({ path }) => ({ path, namespace: 'icons' }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'icons' }, () => ({
            contents: 'export default ({ name }) => `[${name}]`;',
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({
            contents: 'module.exports = globalThis.primitivesTestMocks;',
          }));
        },
      },
    ],
  });
  app = createRequire(import.meta.url)(outFile);
});

beforeEach(() => {
  views = [];
  pressables = [];
});

after(() => {
  delete globalThis.primitivesTestMocks;
  rmSync(outDir, { recursive: true, force: true });
});

for (const [gap, expected] of Object.entries(GAPS)) {
  test(`AC2, AC6: gap "${gap}" geeft dezelfde afstand in Row, Row met scroll en Stack`, () => {
    app.render('Row', { gap, children: 'x' });
    app.render('Row', { gap, scroll: true, children: 'x' });
    app.render('Stack', { gap, children: 'x' });
    assert.deepEqual(views.map((view) => flatten(view.style).gap), [expected, expected, expected]);
    assert.deepEqual(views.map((view) => flatten(view.style).flexDirection), ['row', 'row', 'column']);
  });
}

for (const [padding, expected] of Object.entries(PADDINGS)) {
  test(`AC2, AC6: padding "${padding}" geeft dezelfde ruimte in Stack`, () => {
    app.render('Stack', { padding, children: 'x' });
    assert.equal(flatten(views[0].style).padding, expected);
  });
}

test('AC2: een gesloten Menu toont niets', () => {
  assert.equal(app.render('Menu', { visible: false, onClose: () => {}, items: [{ label: 'Wijzig', onPress: () => {} }] }), '');
  assert.equal(views.length + pressables.length, 0);
});

test('AC2, AC3: een open Menu heeft labels en rollen, en sluit na een keuze of een tik ernaast', () => {
  const calls = [];
  app.render('Menu', {
    visible: true,
    onClose: () => calls.push('sluit'),
    items: [{ label: 'Wijzig', onPress: () => calls.push('wijzig') }],
  });
  assert.equal(views[0].accessibilityRole, 'menu');
  assert.deepEqual(
    pressables.map((item) => [item.accessibilityRole, item.accessibilityLabel]),
    [['button', 'Menu sluiten'], ['menuitem', 'Wijzig']],
  );
  pressables[1].onPress();
  assert.deepEqual(calls, ['wijzig', 'sluit']);
  pressables[0].onPress();
  assert.deepEqual(calls, ['wijzig', 'sluit', 'sluit']);
});

for (const on of [true, false]) {
  test(`AC3: Checkbox en Radio melden hun label, rol en stand (${on ? 'aan' : 'uit'})`, () => {
    const calls = [];
    app.render('Checkbox', { label: 'Akkoord', checked: on, onChange: (value) => calls.push(value) });
    app.render('Radio', { label: 'Optie A', value: 'a', selected: on, onSelect: (value) => calls.push(value) });
    assert.deepEqual(
      pressables.map((item) => [item.accessibilityRole, item.accessibilityLabel, item['aria-checked']]),
      [['checkbox', 'Akkoord', on], ['radio', 'Optie A', on]],
    );
    pressables.forEach((item) => item.onPress());
    assert.deepEqual(calls, [!on, 'a']);
  });
}

test('Story_012: Checkbox heeft een raakvlak van minstens 48, een testID en alleen een vinkje als hij aan staat', () => {
  const props = { label: 'Akkoord', onChange: () => {}, testID: 'akkoord' };
  assert.equal(app.render('Checkbox', { ...props, checked: true }), '[checkmark]Akkoord');
  assert.equal(app.render('Checkbox', { ...props, checked: false }), 'Akkoord');
  assert.ok(flatten(pressables[0].style).minHeight >= 48);
  assert.equal(pressables[0].testID, 'akkoord');
  assert.ok(flatten(views[0].style).width > 0 && flatten(views[0].style).height > 0);
});

test('AC3: alleen een klikbare Card is een knop, met een label', () => {
  app.render('Card', { children: 'x' });
  assert.equal(pressables.length, 0);
  app.render('Card', { children: 'x', onPress: () => {}, accessibilityLabel: 'Alfa, 3 leden' });
  assert.deepEqual([pressables[0].accessibilityRole, pressables[0].accessibilityLabel], ['button', 'Alfa, 3 leden']);
});

test('de verwijderknop van een Tag heeft een label en rol', () => {
  app.render('Tag', { label: 'Tripel', onRemove: () => {} });
  assert.deepEqual([pressables[0].accessibilityRole, pressables[0].accessibilityLabel], ['button', 'Tripel verwijderen']);
});
