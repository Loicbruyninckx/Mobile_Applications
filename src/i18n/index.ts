import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import fr from './fr.json';
import nl from './nl.json';

export type Language = 'nl' | 'fr' | 'en';

/** De talen van de app, met hun eigen naam. Die naam wordt nooit vertaald (Story_015, design hoofdstuk 7). */
export const LANGUAGE_NAMES: Record<Language, string> = { nl: 'Nederlands', fr: 'Français', en: 'English' };
export const LANGUAGES: Language[] = ['nl', 'fr', 'en'];

/** Voor datums. België voor Nederlands en Frans, en 28 December 2026 in het Engels. */
const LOCALES: Record<Language, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-GB' };

type Texts = typeof nl;

/** Alle paden naar een tekst, zoals `common.back`. Een typfout in een sleutel is zo een typefout. */
type PathsOf<T, Prefix extends string = ''> = {
  [Key in keyof T & string]: T[Key] extends string ? `${Prefix}${Key}` : PathsOf<T[Key], `${Prefix}${Key}.`>;
}[keyof T & string];

export type TranslationKey = PathsOf<Texts>;
export type TextValues = Record<string, string | number>;

/** Een tekst die nog vertaald moet worden. Bewaar dit in plaats van een zin, dan wisselt een melding mee van taal (Story_015, AC2). */
export interface Message {
  key: TranslationKey;
  values?: TextValues;
}

/** Door het type `Texts` is een ontbrekende sleutel in Frans of Engels ook een typefout (Story_015, AC7). */
const resources: Record<Language, { translation: Texts }> = {
  nl: { translation: nl },
  fr: { translation: fr },
  en: { translation: en },
};

/** Engels tot `LanguageProvider` de taal kiest (Story_015, BR-54). React maakt tekst zelf veilig, dus i18next hoeft dat niet te doen. */
const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  nsSeparator: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

/** Geeft de taal van dit moment. */
export function getLanguage(): Language {
  return LANGUAGES.find((language) => language === i18n.language) ?? 'en';
}

/** Zet de taal van de hele app. Alle teksten zitten in de app, dus dit gaat meteen in (Story_015, AC2). */
export function changeLanguage(language: Language): void {
  void i18n.changeLanguage(language);
}

/**
 * Vertaalt een sleutel of een bewaarde melding naar de taal van dit moment (Story_015, BR-56).
 * In een component gebruik je `t` uit `useLanguage`, want die tekent opnieuw als de taal verandert.
 */
export function translate(text: TranslationKey | Message, values?: TextValues): string {
  return typeof text === 'string' ? i18n.t(text, values ?? {}) : i18n.t(text.key, text.values ?? {});
}

/**
 * Kiest enkelvoud of meervoud, bijvoorbeeld `count.members.one`. In het Frans is 0 ook enkelvoud: "0 bière" (Story_015).
 * Het meervoud van i18next zelf gebruikt `Intl.PluralRules`, en dat bestaat niet op Android (Hermes).
 */
export function countKey(name: keyof Texts['count'], count: number): TranslationKey {
  const isSingular = getLanguage() === 'fr' ? count < 2 : count === 1;
  return isSingular ? `count.${name}.one` : `count.${name}.many`;
}

/** Schrijft een getal met een komma, of met een punt in het Engels (Story_015, AC5). */
export function formatNumber(number: number | string): string {
  return getLanguage() === 'en' ? String(number) : String(number).replace('.', ',');
}

/** Schrijft een datum in de taal van dit moment, bijvoorbeeld "28 décembre 2026". In het Frans is de eerste dag "1er" (Story_015, AC5). */
export function formatLocalDate(date: Date, month: 'short' | 'long'): string {
  const language = getLanguage();
  const text = date.toLocaleDateString(LOCALES[language], { day: 'numeric', month, year: 'numeric' });
  return language === 'fr' ? text.replace(/^1(?=\s)/, '1er') : text;
}
