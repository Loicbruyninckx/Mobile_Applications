import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it } from 'vitest';
import { changeLanguage, countKey, LANGUAGE_NAMES, LANGUAGES, translate, type Language, type TranslationKey } from '../../src/i18n';
import { AppError, toMessage } from '../../src/i18n/AppError';

const readJson = (language: Language): unknown => JSON.parse(readFileSync(`src/i18n/${language}.json`, 'utf8'));

/** Maakt van de geneste teksten één lijst: `common.back` met zijn tekst. */
function flatten(value: unknown, prefix = ''): [string, unknown][] {
  if (typeof value !== 'object' || !value) return [[prefix, value]];
  return Object.entries(value).flatMap(([key, child]) => flatten(child, prefix === '' ? key : `${prefix}.${key}`));
}

const texts = Object.fromEntries(LANGUAGES.map((language) => [language, new Map(flatten(readJson(language)))]));
const dutchKeys = [...texts.nl.keys()].sort();

/** De invulvariabelen `{{x}}` en de verwijzingen `$t(x)` in een tekst. */
const slotsOf = (text: unknown) => (String(text).match(/\{\{\w+\}\}|\$t\([\w.]+\)/g) ?? []).sort();

afterEach(() => changeLanguage('nl'));

describe('De vertaalbestanden (Story_015, AC7)', () => {
  it.each(LANGUAGES)('%s heeft precies dezelfde sleutels als het Nederlands', (language) => {
    expect([...texts[language].keys()].sort()).toEqual(dutchKeys);
  });

  it.each(LANGUAGES)('%s heeft geen lege tekst en geen spaties vooraan of achteraan', (language) => {
    const wrong = [...texts[language]].filter(([, text]) => typeof text !== 'string' || text === '' || text !== text.trim());
    expect(wrong).toEqual([]);
  });

  it.each(LANGUAGES)('%s gebruikt dezelfde invulvariabelen en verwijzingen als het Nederlands', (language) => {
    const wrong = dutchKeys.filter((key) => slotsOf(texts[language].get(key)).join() !== slotsOf(texts.nl.get(key)).join());
    expect(wrong).toEqual([]);
  });

  it('elke verwijzing bestaat, en niemand gebruikt {{count}}, want dan kiest i18next zelf het meervoud', () => {
    [...texts.nl.values()].flatMap(slotsOf).forEach((slot) => {
      expect(slot).not.toBe('{{count}}');
      if (slot.startsWith('$t(')) expect(dutchKeys).toContain(slot.slice(3, -1));
    });
  });

  it('Frans en Engels zijn echt vertaald: alleen deze teksten zijn gelijk aan het Nederlands', () => {
    const same = (language: Language) => dutchKeys.filter((key) => texts[language].get(key) === texts.nl.get(key));
    expect(same('fr')).toEqual(['add.alcoholExample', 'add.cafe', 'cafe.header', 'count.weekCafes.many', 'count.weekCafes.one', 'time.minutes']);
    expect(same('en')).toEqual([
      'add.alcohol', 'add.post', 'add.review', 'common.percent', 'common.quote', 'count.ratings.many', 'count.ratings.one', 'detail.header', 'groups.join', 'home.greeting', 'home.period.week', 'home.recent', 'login.registerTitleAccent', 'privacy.header', 'score.label', 'tabs.home', 'tabs.ratings', 'time.days', 'time.minutes',
    ]);
  });

  it('in het Frans staat een vaste spatie voor ? ! : ; en rond aanhalingstekens', () => {
    const wrong = [...texts.fr].filter(([, text]) => / [?!:;»%]|« |[^\s\u00a0][?!»]/.test(String(text)));
    expect(wrong).toEqual([]);
  });
});

describe('Vertalen (Story_015)', () => {
  it('BR-58: het woord om te bevestigen komt in elke taal uit één sleutel', () => {
    const words: [Language, string][] = [['nl', 'VERWIJDER'], ['fr', 'SUPPRIMER'], ['en', 'DELETE']];
    words.forEach(([language, word]) => {
      changeLanguage(language);
      expect(translate('delete.word')).toBe(word);
      expect(translate('delete.typeWord')).toContain(` ${word} `);
      expect(translate('privacy.deleteAll.how')).toContain(` ${word}.`);
      expect(translate('privacy.deleteAll.how')).toContain(translate('profile.deleteAccount'));
      expect(translate('privacy.where.places')).toContain(translate('location.openMap'));
    });
  });

  it.each<[Language, string, string, string]>([
    ['nl', '0 bieren', '1 bier', '2 bieren'],
    ['fr', '0 bière', '1 bière', '2 bières'],
    ['en', '0 beers', '1 beer', '2 beers'],
  ])('kiest in %s het juiste enkelvoud en meervoud, zonder Intl.PluralRules zoals op Android', (language, ...expected) => {
    const original = Object.getOwnPropertyDescriptor(Intl, 'PluralRules') ?? {};
    Object.defineProperty(Intl, 'PluralRules', { configurable: true, value: undefined });
    try {
      changeLanguage(language);
      expect([0, 1, 2].map((number) => translate(countKey('beers', number), { number }))).toEqual(expected);
    } finally {
      Object.defineProperty(Intl, 'PluralRules', original);
    }
  });

  it('BR-57: een naam van een gebruiker wordt nooit vertaald of ingevuld', () => {
    ['{{group}}', '$t(delete.word)', "L'Étoile & <b>"].forEach((group) => {
      expect(translate('groups.joined', { group })).toBe(`Je bent lid van ${group}!`);
    });
  });

  it('BR-56: een bewaarde fout wisselt mee van taal, en een onverwachte Engelse fout lekt nooit', () => {
    const saved = toMessage(new AppError('errors.usernameLength', { min: 3, max: 30 }), 'errors.general');
    expect(translate(saved)).toBe('Je gebruikersnaam moet 3 tot 30 tekens lang zijn.');
    changeLanguage('fr');
    expect(translate(saved)).toBe("Ton nom d'utilisateur doit compter de 3 à 30 caractères.");
    [new TypeError('Failed to fetch'), 'tekst', undefined].forEach((error) => {
      expect(translate(toMessage(error, 'errors.general'))).toBe("Une erreur s'est produite. Réessaie.");
    });
  });
});

const sourceFiles = ['app', 'src'].flatMap((folder) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name) && !name.endsWith('.stories.tsx'))
    .map((name) => join(folder, name)),
);

/** Teksten die in elke taal gelijk zijn, of die alleen een ontwikkelaar ziet. */
const NOT_TRANSLATED = [
  'BIERAPP', '18+', 'K7P2QX', 'BIERAPP:', '/5 ·', 'Time-out', '*', '×', '›',
  'useJoinResult hoort binnen JoinResultProvider.',
  // Waarschuwingen in de console van `useAppFonts`.
  'De lettertypes konden niet geladen worden.', 'De lettertypes zijn na', 'seconden nog niet geladen.',
  // Het einde van een samengestelde sleutel in `ratingService`.
  'Invalid', 'Save',
  ...Object.values(LANGUAGE_NAMES),
];
const TEXT_PROPS = /^(label|title|subtitle|description|placeholder|message|text|prefix|aside|name|.*Label|aria-label|.*Hint)$/;

/** Zoekt losse tekst die in een vertaalbestand hoort: tekst in JSX, in een tekst-prop, of een zin in de code. */
function findLooseTexts(path: string): string[] {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const add = (text: string) => {
    if (/\p{L}/u.test(text) && !NOT_TRANSLATED.includes(text.trim())) found.push(text.trim());
  };
  /** Een zin: twee woorden met een spatie ertussen, of een woord met een hoofdletter en verder kleine letters. */
  const looksLikeText = (text: string) => /\p{L}{2,} \p{L}/u.test(text) || /^\p{Lu}\p{Ll}+$/u.test(text) || /[à-ÿ…“”]/.test(text);

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isJsxText(node)) add(node.text);
    if (ts.isJsxAttribute(node) && TEXT_PROPS.test(node.name.getText()) && node.initializer !== undefined && ts.isStringLiteral(node.initializer)) {
      const tag = node.parent.parent.getText().slice(0, 5);
      if (!(node.name.getText() === 'name' && tag === '<Icon')) add(node.initializer.text);
    } else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) && looksLikeText(node.text)) {
      add(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('De teksten in de code (Story_015, AC4)', () => {
  /** Code zonder tekst voor de gebruiker: vragen aan de database, en fouten voor de ontwikkelaar. */
  const DEVELOPER_FILES = ['itemService.ts', 'supabaseClient.ts', 'rowParsers.ts'];

  it('er staat geen losse zin in een scherm, component, service of hook', () => {
    const loose = sourceFiles
      .filter((path) => !DEVELOPER_FILES.some((name) => path.endsWith(name)))
      .flatMap((path) => findLooseTexts(path).map((text) => `${path}: ${text}`));
    expect(loose).toEqual([]);
  });

  it('de zoeker vindt echt losse tekst', () => {
    // Zonder deze controle zou een kapotte zoeker de test hierboven altijd laten slagen.
    expect(findLooseTexts('src/components/primitives/Radio.stories.tsx').length).toBeGreaterThan(0);
  });

  it('elke sleutel wordt gebruikt', () => {
    const code = sourceFiles.map((path) => readFileSync(path, 'utf8')).join('\n');
    /** Sleutels die de code samenstelt, zoals `score.${score}`. */
    const built = /^(count\.\w+\.(one|many)|home\.period\.(all|day|week|month|year)|score\.[1-5]|errors\.(beer|cafe|rating)(Invalid|Save))$/;
    const unused = dutchKeys.filter((key) => !built.test(key) && !code.includes(`'${key}'`));
    expect(unused).toEqual([]);
    const counts = new Set(dutchKeys.filter((key) => key.startsWith('count.')).map((key) => key.split('.')[1]));
    counts.forEach((name) => expect(code).toContain(`countKey('${name}'`));
  });

  it('elke sleutel in de code bestaat', () => {
    const groups = [...new Set(dutchKeys.map((key) => key.split('.')[0]))].join('|');
    const code = sourceFiles.map((path) => readFileSync(path, 'utf8')).join('\n');
    const used = [...code.matchAll(new RegExp(`'((?:${groups})\\.[\\w.]+)'`, 'g'))].map((match) => match[1]);
    expect(used.length).toBeGreaterThan(200);
    expect(used.filter((key) => !texts.nl.has(key))).toEqual([]);
  });
});

describe('De toestemmingsvragen van iOS (Story_015, BR-56)', () => {
  it('app.json heeft voor elke taal dezelfde drie vragen, zonder dubbele aanhalingstekens', () => {
    const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
    expect(Object.keys(expo.locales).sort()).toEqual([...LANGUAGES].sort());
    LANGUAGES.forEach((language) => {
      expect(Object.keys(expo.locales[language])).toEqual(['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSLocationWhenInUseUsageDescription']);
      expect(Object.values(expo.locales[language]).join()).not.toContain('"');
    });
    const camera = expo.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === 'expo-camera');
    expect(expo.locales.nl.NSCameraUsageDescription).toBe(camera[1].cameraPermission);
  });
});

/** Alleen om te bewaken dat het type van een sleutel echt streng is. */
// @ts-expect-error een onbekende sleutel is een typefout
const wrongKey: TranslationKey = 'common.bestaatNiet';
void wrongKey;
