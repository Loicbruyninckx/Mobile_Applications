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
let inputs;
let images;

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
    Image: (props) => {
      images.push(props);
      return undefined;
    },
    View: recordView,
    TextInput: (props) => {
      inputs.push(props);
      return undefined;
    },
    ActivityIndicator: () => '[wiel]',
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
        import { ErrorText } from './src/components/primitives/ErrorText';
        import { InputField } from './src/components/primitives/InputField';
        import { RadioGroup } from './src/components/primitives/RadioGroup';
        import { Spinner } from './src/components/primitives/Spinner';
        import { Toast } from './src/components/primitives/Toast';
        import { Avatar } from './src/components/primitives/Avatar';
        import { MenuRow } from './src/components/MenuRow';
        import { PhotoManager } from './src/components/PhotoManager';
        import { StyledButton } from './src/components/StyledButton';
        import { DisplayModeContext } from './src/hooks/useTheme';
        const components = { Avatar, Card, Checkbox, ErrorText, InputField, Menu, MenuRow, PhotoManager, Radio, RadioGroup, Row, Spinner, Stack, StyledButton, Tag, Toast };
        export const renderIn = (mode, name, props) =>
          renderToStaticMarkup(
            createElement(DisplayModeContext.Provider, { value: { mode, setMode: () => {} } }, createElement(components[name], props)),
          );
        export const render = (name, props) => renderToStaticMarkup(createElement(components[name], props));`,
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
  inputs = [];
  images = [];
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

const HIGH_CONTRAST = [
  ['black-on-white', '#000000', '#FFFFFF'],
  ['white-on-black', '#FFFFFF', '#000000'],
];

test('Story_014: Radio is een rij van minstens 48 hoog met een stip bij de keuze en een testID', () => {
  app.render('Radio', { label: 'Normaal', value: 'normal', selected: true, onSelect: () => {}, testID: 'keuze' });
  const [circle, dot] = views.map((view) => flatten(view.style));
  assert.ok(flatten(pressables[0].style).minHeight >= 48);
  assert.equal(pressables[0].testID, 'keuze');
  assert.ok(circle.width === 24 && dot.width === 12);
  views = [];
  app.render('Radio', { label: 'Normaal', value: 'normal', selected: false, onSelect: () => {} });
  assert.equal(views.filter((view) => flatten(view.style).width === 12).length, 0);
});

test('Story_014: RadioGroup heeft een naam en rol, en geeft de gekozen waarde door', () => {
  const calls = [];
  const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  app.render('RadioGroup', { label: 'Weergave', options, value: 'a', onChange: (value) => calls.push(value) });
  assert.deepEqual([views[0].role, views[0]['aria-label']], ['radiogroup', 'Weergave']);
  assert.deepEqual(pressables.map((item) => item['aria-checked']), [true, false]);
  pressables[1].onPress();
  assert.deepEqual(calls, ['b']);
});

test('Story_014, BR-51: een fout en een melding hebben een icoon', () => {
  assert.equal(app.render('ErrorText', { children: 'Fout' }), '[alert-circle]Fout');
  const toast = { message: 'Opgeslagen!', emoji: '🍺', visible: true };
  assert.equal(app.render('Toast', { ...toast, variant: 'success' }), '[checkmark-circle]Opgeslagen! 🍺');
  assert.equal(app.render('Toast', { ...toast, variant: 'error' }), '[alert-circle]Opgeslagen! 🍺');
  assert.equal(app.renderIn('white-on-black', 'Toast', { ...toast, variant: 'success' }), '[checkmark-circle]Opgeslagen!');
});

for (const [mode, ink, paper] of HIGH_CONTRAST) {
  test(`Story_014, BR-49 en BR-50: vlakken, knoppen en velden in ${mode}`, () => {
    app.renderIn(mode, 'Card', { children: 'x' });
    const card = flatten(views[0].style);
    assert.deepEqual([card.backgroundColor, card.borderWidth, card.borderColor], [paper, 2, ink]);

    app.renderIn(mode, 'StyledButton', { label: 'Post', onPress: () => {} });
    app.renderIn(mode, 'StyledButton', { label: 'Post', onPress: () => {}, disabled: true });
    app.renderIn(mode, 'StyledButton', { label: 'Post', onPress: () => {}, disabled: true, isLoading: true });
    const [normal, disabled, loading] = pressables.map((item) => flatten(item.style));
    assert.deepEqual([normal.backgroundColor, normal.borderStyle, normal.opacity], [ink, undefined, undefined]);
    assert.deepEqual([disabled.backgroundColor, disabled.borderStyle, disabled.opacity], [paper, 'dashed', undefined]);
    assert.deepEqual([loading.backgroundColor, loading.borderStyle, loading.opacity], [ink, undefined, undefined]);
    assert.equal(app.renderIn(mode, 'Spinner', {}).includes('[wiel]'), false);

    const field = { label: 'E-mail', value: '', onChangeText: () => {}, placeholder: 'naam@voorbeeld.be' };
    assert.equal(app.renderIn(mode, 'InputField', field), 'E-mailnaam@voorbeeld.be');
    assert.equal(app.renderIn(mode, 'InputField', { ...field, placeholder: '••••••••' }), 'E-mail');
    assert.deepEqual(inputs.map((input) => input.placeholder), [undefined, undefined]);
  });
}

test('Story_014, AC10: in Normaal staat de voorbeeldtekst in het veld en draait het wiel', () => {
  app.render('InputField', { label: 'E-mail', value: '', onChangeText: () => {}, placeholder: 'naam@voorbeeld.be' });
  assert.equal(inputs[0].placeholder, 'naam@voorbeeld.be');
  assert.equal(app.render('Spinner', {}), '[wiel]');
});

test('Story_016, BR-61: Avatar toont één hoofdletter, ook met spaties vooraan, een emoji of zonder naam', () => {
  const letters = ['Niels Jacobs', '  loïc', 'élise', '🍺bier', '', undefined].map((name) => app.render('Avatar', { name }));
  assert.deepEqual(letters, ['N', 'L', 'É', '🍺', '?', '?']);
});

test('Story_016: Avatar is verborgen voor de schermlezer, behalve met een label', () => {
  app.render('Avatar', { name: 'Niels', testID: 'foto' });
  app.render('Avatar', { name: 'Niels', testID: 'foto', accessibilityLabel: 'Je profielfoto' });
  app.render('Avatar', { name: 'Niels', testID: 'foto', uri: 'https://x/a.jpg' });
  app.render('Avatar', { name: 'Niels', testID: 'foto', uri: 'https://x/a.jpg', accessibilityLabel: 'Je profielfoto' });
  const summary = [...views, ...images].map((item) => [item.testID, item['aria-hidden'], item.accessibilityRole, item.accessibilityLabel]);
  assert.deepEqual(summary, [
    ['foto-letter', true, undefined, undefined],
    ['foto-letter', undefined, 'image', 'Je profielfoto'],
    ['foto-image', true, undefined, undefined],
    ['foto-image', undefined, 'image', 'Je profielfoto'],
  ]);
  assert.equal(flatten(images[0].style).borderRadius, 999);
});

/** De kaart van PhotoManager zoals op Android, met camera. */
const managerProps = (photo = {}, props = {}) => ({
  photo: { isOpen: true, ...photo },
  hasPhoto: true,
  canTakePhoto: true,
  addLabel: 'Toevoegen',
  changeLabel: 'Wijzigen',
  removeLabel: 'Verwijder',
  title: 'Titel',
  hint: 'Uitleg',
  testID: 'foto',
  ...props,
});
const buttonIds = () => pressables.map((item) => item.testID);

test('Story_016, BR-60: PhotoManager toont dicht één knop, en open alleen de keuzes die kunnen', () => {
  app.render('PhotoManager', managerProps({ isOpen: false }));
  app.render('PhotoManager', managerProps({ isOpen: false }, { hasPhoto: false }));
  assert.deepEqual(pressables.map((item) => item.accessibilityLabel), ['Wijzigen', 'Toevoegen']);
  pressables = [];
  app.render('PhotoManager', managerProps());
  assert.deepEqual(buttonIds(), ['foto-camera', 'foto-gallery', 'foto-remove', 'foto-cancel']);
  assert.ok(pressables.every((item) => item.accessibilityRole === 'button' && flatten(item.style).minHeight >= 48));
  pressables = [];
  app.render('PhotoManager', managerProps({}, { hasPhoto: false, canTakePhoto: false }));
  assert.deepEqual(buttonIds(), ['foto-gallery', 'foto-cancel']);
});

test('Story_016, AC6: tijdens het bewaren zijn alle knoppen uit, met één wiel en een tekst', () => {
  for (const [busy, text] of [['camera', 'Bezig met bewaren…'], ['gallery', 'Bezig met bewaren…'], ['remove', 'Bezig met verwijderen…']]) {
    pressables = [];
    const html = app.render('PhotoManager', managerProps({ busy }));
    assert.deepEqual(pressables.map((item) => item.disabled), [true, true, true, true]);
    assert.equal(html.split('[wiel]').length, 2);
    assert.ok(html.includes(text));
  }
});

test('Story_016, AC5: een geweigerde camera geeft uitleg, en alleen "Open instellingen" als vragen niet meer kan', () => {
  const html = app.render('PhotoManager', managerProps({ denial: { canAskAgain: true } }));
  assert.ok(html.includes('Geen toegang tot je camera. Kies een foto uit je galerij.'));
  assert.ok(!buttonIds().includes('foto-settings'));
  app.render('PhotoManager', managerProps({ denial: { canAskAgain: false } }));
  assert.ok(buttonIds().includes('foto-settings'));
});

test('Story_016, AC6: een uitgeschakelde MenuRow is gedimd, en in zwart-wit een streepjesrand', () => {
  const row = { label: 'Uitloggen', onPress: () => {}, disabled: true };
  app.render('MenuRow', row);
  app.renderIn('black-on-white', 'MenuRow', row);
  const [normal, contrast] = pressables.map((item) => ({ ...flatten(item.style), disabled: item.disabled }));
  assert.deepEqual([normal.disabled, normal.opacity, normal.borderStyle], [true, 0.7, undefined]);
  assert.deepEqual([contrast.disabled, contrast.opacity, contrast.borderStyle], [true, undefined, 'dashed']);
});
