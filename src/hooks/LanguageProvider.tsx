import { useEffect, useMemo, useState } from 'react';
import { changeLanguage, translate, type Language } from '../i18n';
import { applyLanguageToPage, readLanguage, saveLanguage } from '../services/languageService';
import { LanguageContext } from './useLanguage';

/** Leest de taal en zet ze meteen, vóór de schermen tekenen. */
function startLanguage(): Language {
  const language = readLanguage();
  changeLanguage(language);
  return language;
}

/**
 * Zet de taal voor de hele app en bewaart een keuze op het toestel (Story_015, BR-54 en BR-55).
 * De taal is gekend vóór het eerste scherm, zodat de app niet eerst in een andere taal flitst.
 * De opbouw blijft gelijk bij een andere keuze, dus ingevulde velden blijven staan (AC2).
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(startLanguage);

  useEffect(() => applyLanguageToPage(language, translate('common.pageDescription')), [language]);

  const value = useMemo(
    () => ({
      setLanguage: (newLanguage: Language) => {
        changeLanguage(newLanguage);
        setLanguage(newLanguage);
        saveLanguage(newLanguage);
      },
    }),
    [],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
