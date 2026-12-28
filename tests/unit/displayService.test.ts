import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'bierapp.display-mode';
const device = vi.hoisted(() => ({ os: 'android', stored: new Map<string, string>(), isBroken: false }));

vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return device.os;
    },
  },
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
  return vi.importActual<typeof import('../../src/services/displayService')>('../../src/services/displayService');
}

beforeEach(() => {
  device.stored.clear();
  device.isBroken = false;
  vi.stubGlobal('localStorage', storage);
});

describe.each(['android', 'web'])('De weergave bewaren op %s (Story_014)', (os) => {
  it('BR-48: zonder keuze geldt Normaal, en een keuze blijft bewaard na een herstart', async () => {
    const service = await loadService(os);
    expect(service.readDisplayMode()).toBe('normal');
    service.saveDisplayMode('white-on-black');
    expect((await loadService(os)).readDisplayMode()).toBe('white-on-black');
  });

  it.each(['', 'paars', 'BLACK-ON-WHITE', 'constructor'])('AC9: de ongeldige waarde "%s" wordt Normaal', async (value) => {
    device.stored.set(KEY, value);
    expect((await loadService(os)).readDisplayMode()).toBe('normal');
  });

  it('AC9: kan het toestel niet lezen of schrijven, dan start de app in Normaal zonder fout', async () => {
    device.isBroken = true;
    const service = await loadService(os);
    expect(service.readDisplayMode()).toBe('normal');
    expect(() => service.saveDisplayMode('black-on-white')).not.toThrow();
  });
});

it('de webpagina leest dezelfde naam uit de opslag', () => {
  expect(readFileSync('public/index.html', 'utf8')).toContain(`localStorage.getItem('${KEY}')`);
});
