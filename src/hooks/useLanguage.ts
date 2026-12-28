import { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { getLanguage, translate, type Language } from '../i18n';

interface LanguageValue {
  setLanguage: (language: Language) => void;
}

/** De functie om de taal te wijzigen. Zonder `LanguageProvider`, zoals in Storybook en in tests, doet ze niets. */
export const LanguageContext = createContext<LanguageValue>({ setLanguage: () => {} });

/**
 * Geeft de taal, de functie om ze te wijzigen en `t` om teksten te vertalen (Story_015, AC2).
 * Een component met deze hook tekent opnieuw bij een andere taal en houdt haar state.
 */
export function useLanguage() {
  // Alleen nodig om opnieuw te tekenen als de taal verandert.
  useTranslation();
  const { setLanguage } = useContext(LanguageContext);
  return { language: getLanguage(), setLanguage, t: translate };
}
