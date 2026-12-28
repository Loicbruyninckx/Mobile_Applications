import { Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { LANGUAGES, type Language } from '../i18n';

/** De naam waaronder de keuze op het toestel staat. `public/index.html` leest dezelfde naam. */
const LANGUAGE_KEY = 'bierapp.language';

const isWeb = Platform.OS === 'web';

const findLanguage = (code: unknown): Language | undefined => LANGUAGES.find((language) => language === code);

/** Leest de keuze van het toestel. Een onbekende of onleesbare waarde telt als geen keuze (Story_015, AC9). */
function readStoredLanguage(): Language | undefined {
  try {
    return findLanguage(isWeb ? localStorage.getItem(LANGUAGE_KEY) : SecureStore.getItem(LANGUAGE_KEY));
  } catch {
    return undefined;
  }
}

/** Geeft de eerste taal van het toestel. Is dat geen Nederlands, Frans of Engels, dan Engels (Story_015, BR-54). */
function readDeviceLanguage(): Language {
  try {
    return findLanguage(getLocales()[0]?.languageCode) ?? 'en';
  } catch {
    return 'en';
  }
}

/**
 * Geeft de taal om mee te starten: de bewaarde keuze, en anders de taal van het toestel (Story_015, BR-54 en BR-55).
 * Dit gebeurt synchroon, zodat het eerste scherm meteen in de juiste taal staat.
 */
export function readLanguage(): Language {
  return readStoredLanguage() ?? readDeviceLanguage();
}

/**
 * Bewaart de taal op het toestel, los van het account. Uitloggen wist ze dus niet (Story_015, BR-55).
 * Lukt het bewaren niet, dan geldt de keuze tot de app sluit. Daarom gooit deze functie geen fout.
 */
export function saveLanguage(language: Language): void {
  try {
    if (isWeb) localStorage.setItem(LANGUAGE_KEY, language);
    else SecureStore.setItem(LANGUAGE_KEY, language);
  } catch {
    // De keuze staat al op het scherm. Een melding zou de gebruiker niets laten oplossen.
  }
}

/** Zet de taal en de beschrijving van de webpagina, voor schermlezers en de browser (Story_015, AC8). Op native doet dit niets. */
export function applyLanguageToPage(language: Language, description: string): void {
  if (!isWeb) return;
  document.documentElement.lang = language;
  document.querySelector('meta[name="description"]')?.setAttribute('content', description);
}
