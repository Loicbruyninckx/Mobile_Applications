import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { DisplayMode } from '../theme/colors';

/** De naam waaronder de keuze op het toestel staat. `public/index.html` leest dezelfde naam. */
const DISPLAY_MODE_KEY = 'bierapp.display-mode';

const DISPLAY_MODES: DisplayMode[] = ['normal', 'black-on-white', 'white-on-black'];

const isWeb = Platform.OS === 'web';

/**
 * Leest de gekozen weergave van het toestel (Story_014, BR-48).
 * Dit gebeurt synchroon, zodat het eerste scherm meteen juist is. Een onbekende of onleesbare waarde wordt Normaal (AC9).
 */
export function readDisplayMode(): DisplayMode {
  try {
    const stored = isWeb ? localStorage.getItem(DISPLAY_MODE_KEY) : SecureStore.getItem(DISPLAY_MODE_KEY);
    return DISPLAY_MODES.find((mode) => mode === stored) ?? 'normal';
  } catch {
    return 'normal';
  }
}

/**
 * Bewaart de weergave op het toestel, los van het account. Uitloggen wist ze dus niet (Story_014, BR-48).
 * Lukt het bewaren niet, dan geldt de keuze tot de app sluit. Daarom gooit deze functie geen fout.
 */
export function saveDisplayMode(mode: DisplayMode): void {
  try {
    if (isWeb) localStorage.setItem(DISPLAY_MODE_KEY, mode);
    else SecureStore.setItem(DISPLAY_MODE_KEY, mode);
  } catch {
    // De keuze staat al op het scherm. Een melding zou de gebruiker niets laten oplossen.
  }
}

/**
 * Laat de browser de weergave volgen: de pagina achter de app en de themakleur (Story_014, AC2).
 * De stijl per weergave staat in `public/index.html`. Op native doet dit niets.
 */
export function applyDisplayModeToPage(mode: DisplayMode, themeColor: string): void {
  if (!isWeb) return;
  document.documentElement.dataset.displayMode = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
}
