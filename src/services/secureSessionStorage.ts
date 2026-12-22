import type { SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

/** Een teken is hoogstens 3 bytes, dus een stuk blijft onder de grens van 2048 bytes van SecureStore. */
const MAX_CHUNK_LENGTH = 600;

const countKey = (key: string) => `${key}.count`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

/**
 * Splitst een tekst in stukken van maximaal 600 tekens (Story_001, AC2).
 * Een emoji bestaat uit twee delen. Die blijven samen, anders gaat het teken verloren bij het bewaren.
 */
export function splitIntoChunks(value: string): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < value.length) {
    let end = Math.min(start + MAX_CHUNK_LENGTH, value.length);
    const lastCode = value.charCodeAt(end - 1);
    const endsInsideEmoji = end < value.length && lastCode >= 0xd800 && lastCode <= 0xdbff;
    if (endsInsideEmoji) end -= 1;
    chunks.push(value.slice(start, end));
    start = end;
  }
  return chunks;
}

/** Leest het aantal stukken. Geeft undefined als het ontbreekt of geen getal is (Story_001, AC3). */
async function readCount(key: string): Promise<number | undefined> {
  const stored = await SecureStore.getItemAsync(countKey(key));
  return stored !== null && /^\d+$/.test(stored) ? Number(stored) : undefined;
}

/** Leest alle stukken en plakt ze aan elkaar. Geeft undefined als er iets ontbreekt (Story_001, AC3). */
async function readValue(key: string): Promise<string | undefined> {
  const count = await readCount(key);
  if (count === undefined) return undefined;

  let value = '';
  for (let index = 0; index < count; index += 1) {
    const chunk = await SecureStore.getItemAsync(chunkKey(key, index));
    if (chunk === null) return undefined;
    value += chunk;
  }
  return value;
}

/**
 * Verwijdert alle stukken vanaf `firstIndex` (Story_001, AC4).
 * Zoekt ook verder dan het bekende aantal, want na een onderbroken schrijfactie ontbreekt dat aantal.
 * Verwijdert van achter naar voor: bij een onderbreking blijft er geen gat en vindt een volgende keer de rest.
 */
async function removeChunksFrom(key: string, firstIndex: number, knownCount: number): Promise<void> {
  let end = Math.max(firstIndex, knownCount);
  while ((await SecureStore.getItemAsync(chunkKey(key, end))) !== null) end += 1;

  for (let index = end - 1; index >= firstIndex; index -= 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, index));
  }
}

/**
 * Bewaart een waarde in stukken (Story_001, AC2).
 * Het aantal gaat eerst weg en komt als laatste terug. Zo leest de app nooit een mix van oud en nieuw.
 */
async function writeValue(key: string, value: string): Promise<void> {
  const chunks = splitIntoChunks(value);
  const oldCount = (await readCount(key)) ?? 0;

  await SecureStore.deleteItemAsync(countKey(key));
  for (const [index, chunk] of chunks.entries()) {
    await SecureStore.setItemAsync(chunkKey(key, index), chunk);
  }
  await removeChunksFrom(key, chunks.length, oldCount);
  await SecureStore.setItemAsync(countKey(key), String(chunks.length));
}

/** Wist het aantal en alle stukken van een waarde (Story_001, AC4). */
async function removeValue(key: string): Promise<void> {
  const oldCount = (await readCount(key)) ?? 0;
  await SecureStore.deleteItemAsync(countKey(key));
  await removeChunksFrom(key, 0, oldCount);
}

let lastTask: Promise<unknown> = Promise.resolve();

/**
 * Voert opslagacties één voor één uit (Story_001, AC1).
 * Supabase kan lezen terwijl het een vernieuwde sessie bewaart. Zonder wachtrij lijkt de gebruiker dan uitgelogd.
 */
function runInOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = lastTask.then(task);
  // Een mislukte actie mag de volgende niet tegenhouden. De aanroeper krijgt de fout wel via `result`.
  lastTask = result.catch(() => undefined);
  return result;
}

/**
 * Opslag voor de Supabase-sessie op native, versleuteld met expo-secure-store (Story_001, ADR001).
 * Gebruik deze niet op web: daar bestaat SecureStore niet en bewaart Supabase de sessie in localStorage.
 */
export const secureSessionStorage: SupportedStorage = {
  /**
   * Geeft de bewaarde waarde terug. Is ze onvolledig of onleesbaar, dan ziet de gebruiker het loginscherm.
   * Supabase verplicht `null` voor "niets gevonden". Daarom staat dat hier, en alleen hier, in het type.
   */
  getItem: async (key: string): Promise<string | null> => {
    try {
      return (await runInOrder(() => readValue(key))) ?? null;
    } catch {
      return null;
    }
  },

  /** Bewaart de waarde. Gooit een Nederlandse fout als het toestel ze niet kan bewaren. */
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await runInOrder(() => writeValue(key, value));
    } catch {
      throw new Error('Je login kon niet veilig bewaard worden. Probeer opnieuw.');
    }
  },

  /** Wist de waarde. Gooit een Nederlandse fout als dat niet lukt. */
  removeItem: async (key: string): Promise<void> => {
    try {
      await runInOrder(() => removeValue(key));
    } catch {
      throw new Error('Je login kon niet van dit toestel gewist worden. Probeer opnieuw.');
    }
  },
};
