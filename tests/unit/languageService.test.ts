import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'bierapp.language';
const device = vi.hoisted(() => ({
  os: 'android',
  stored: new Map<string, string>(),
  isBroken: false,
  languages: ['nl'] as (string | undefined)[],
}));

vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return device.os;
    },
  },
}));

vi.mock('expo-localization', () => ({
  getLocales: () => device.languages.map((languageCode) => ({ languageCode })),
}));

const storage = vi.hoisted(() => {
  const guard = () => {
    if (device.isBroken) throw new Error('kapot');
  };
  return {
    // SecureStore en localStorage geven allebei `null` als er niets staat.
    getItem: vi.fn((key: string) => {
      guard();
      return device.stored.get(key) ?? null;
    }),
    setItem: vi.fn((key: string, value: string) => {
      guard();
      device.stored.set(key, value);
    }),
  };
});
vi.mock('expo-secure-store', () => storage);

/** Laadt de service opnieuw, want ze kiest het platform bij het laden. */
async function loadService(os: string) {
  device.os = os;
  vi.resetModules();
  return vi.importActual<typeof import('../../src/services/languageService')>('../../src/services/languageService');
}

beforeEach(() => {
  device.stored.clear();
  device.isBroken = false;
  device.languages = ['nl'];
  storage.setItem.mockClear();
  vi.stubGlobal('localStorage', storage);
});

describe.each(['android', 'web'])('De taal kiezen en bewaren op %s (Story_015)', (os) => {
  it.each([
    [['nl', 'en'], 'nl'],
    [['fr', 'nl'], 'fr'],
    [['en'], 'en'],
    [['de', 'nl'], 'en'],
    [[undefined], 'en'],
    [[], 'en'],
  ])('AC1, BR-54: toesteltaal %j geeft %s, en er wordt niets bewaard', async (languages, expected) => {
    device.languages = languages;
    expect((await loadService(os)).readLanguage()).toBe(expected);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('AC2, BR-55: een keuze gaat voor op de toesteltaal en blijft na een herstart', async () => {
    (await loadService(os)).saveLanguage('fr');
    device.languages = ['en'];
    expect((await loadService(os)).readLanguage()).toBe('fr');
  });

  it.each(['', 'de', 'FR', 'constructor'])('AC9: de ongeldige waarde "%s" telt niet, de toesteltaal wel', async (value) => {
    device.stored.set(KEY, value);
    expect((await loadService(os)).readLanguage()).toBe('nl');
  });

  it('AC9: kan het toestel niet lezen of schrijven, dan start de app zonder fout', async () => {
    device.isBroken = true;
    const service = await loadService(os);
    expect(service.readLanguage()).toBe('nl');
    expect(() => service.saveLanguage('fr')).not.toThrow();
  });
});

it('de webpagina leest dezelfde naam uit de opslag', () => {
  expect(readFileSync('public/index.html', 'utf8')).toContain(`localStorage.getItem('${KEY}')`);
});
