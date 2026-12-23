import { beforeEach, describe, expect, it, vi } from 'vitest';
import { secureSessionStorage, splitIntoChunks } from '../../src/services/secureSessionStorage';

const KEY = 'sessie';
const CHUNK = 600;

/** Wat er "op het toestel" staat, en welke sleutels een leesfout geven. */
const { device, unreadable } = vi.hoisted(() => ({ device: new Map<string, string>(), unreadable: new Set<string>() }));

vi.mock('expo-secure-store', () => ({
  // SecureStore geeft zelf `null` als een sleutel niet bestaat. Daarom staat dat hier ook.
  getItemAsync: async (key: string) => {
    if (unreadable.has(key)) throw new Error('onleesbaar');
    return device.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => {
    if (new TextEncoder().encode(value).length > 2048) throw new Error('te groot');
    device.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    device.delete(key);
    unreadable.delete(key);
  },
}));

const chunkKeys = () => [...device.keys()].filter((key) => key !== `${KEY}.count`).sort();

/** Een tekst waarin elk stuk anders is, zodat een foute volgorde opvalt. */
const longText = (length: number) => Array.from({ length }, (_, index) => String.fromCharCode(97 + (Math.floor(index / 100) % 26))).join('');

beforeEach(() => {
  device.clear();
  unreadable.clear();
});

describe('splitIntoChunks', () => {
  it.each([
    [0, 0],
    [1, 1],
    [CHUNK, 1],
    [CHUNK + 1, 2],
    [2 * CHUNK, 2],
    [2 * CHUNK + 1, 3],
  ])('%i tekens geven %i stukken van hoogstens 600', (length, count) => {
    const chunks = splitIntoChunks(longText(length));
    expect(chunks).toHaveLength(count);
    expect(chunks.every((chunk) => chunk.length <= CHUNK)).toBe(true);
    expect(chunks.join('')).toBe(longText(length));
  });

  it('knipt een emoji op de grens niet in twee', () => {
    const text = `${'a'.repeat(CHUNK - 1)}🍺b`;
    expect(splitIntoChunks(text)).toEqual(['a'.repeat(CHUNK - 1), '🍺b']);
  });
});

describe('secureSessionStorage (Story_001)', () => {
  it('splitst een lange waarde en plakt ze weer juist aan elkaar', async () => {
    const value = `${longText(2500)}🍺`;
    await secureSessionStorage.setItem(KEY, value);
    expect(chunkKeys()).toEqual([0, 1, 2, 3, 4].map((index) => `${KEY}.${index}`));
    expect(device.get(`${KEY}.count`)).toBe('5');
    expect(await secureSessionStorage.getItem(KEY)).toBe(value);
  });

  it('een kortere waarde laat geen oude stukken achter', async () => {
    await secureSessionStorage.setItem(KEY, longText(2500));
    await secureSessionStorage.setItem(KEY, 'kort');
    expect([...device.entries()].sort()).toEqual([
      [`${KEY}.0`, 'kort'],
      [`${KEY}.count`, '1'],
    ]);
    expect(await secureSessionStorage.getItem(KEY)).toBe('kort');
  });

  it.each(['0', '1', '2', 'count'])('ontbreekt "%s", dan is er geen waarde in plaats van een halve', async (part) => {
    await secureSessionStorage.setItem(KEY, longText(1500));
    expect(device.delete(`${KEY}.${part}`)).toBe(true);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('een onleesbaar stuk of een onzinnig aantal geeft geen waarde en geen fout', async () => {
    await secureSessionStorage.setItem(KEY, longText(1500));
    unreadable.add(`${KEY}.1`);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
    unreadable.clear();
    device.set(`${KEY}.count`, 'veel');
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('verwijderen wist alle stukken, ook als het aantal ontbreekt', async () => {
    await secureSessionStorage.setItem(KEY, longText(1500));
    await secureSessionStorage.removeItem(KEY);
    expect(device.size).toBe(0);

    await secureSessionStorage.setItem(KEY, longText(1500));
    device.delete(`${KEY}.count`);
    await secureSessionStorage.removeItem(KEY);
    expect(device.size).toBe(0);
    expect(await secureSessionStorage.getItem(KEY)).toBeNull();
  });

  it('verwijderen raakt een andere sleutel niet, en iets wissen dat niet bestaat is geen fout', async () => {
    await secureSessionStorage.setItem('andere', 'blijft');
    await secureSessionStorage.removeItem(KEY);
    expect(await secureSessionStorage.getItem('andere')).toBe('blijft');
  });
});
