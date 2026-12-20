import React, { createContext, useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import i18n, { applyDocumentDirection, SupportedLanguage } from '../i18n';

type Direction = 'rtl' | 'ltr';

interface LanguageContextType {
  language: SupportedLanguage;
  direction: Direction;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
  t: (key: string, defaultAr?: string, defaultEn?: string, vars?: Record<string, unknown>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t: i18nT, i18n: i18nInstance } = useTranslation();
  const language: SupportedLanguage = i18nInstance.language?.startsWith('en') ? 'en' : 'ar';
  const direction: Direction = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    localStorage.setItem('sadat_lang', language);
    applyDocumentDirection(language);
  }, [language]);

  const setLanguage = (lang: SupportedLanguage) => {
    localStorage.setItem('sadat_lang', lang);
    i18n.changeLanguage(lang);
  };

  const toggleLanguage = () => {
    const next: SupportedLanguage = language === 'ar' ? 'en' : 'ar';
    setLanguage(next);
  };

  const t = (
    key: string,
    defaultAr?: string,
    defaultEn?: string,
    vars?: Record<string, unknown>
  ): string => {
    if (i18nInstance.exists(key)) {
      return String(i18nT(key, vars || {}));
    }
    if (language === 'en' && defaultEn) return defaultEn;
    if (defaultAr) return defaultAr;
    return String(i18nT(key, vars || {}));
  };

  return (
    <LanguageContext.Provider value={{ language, direction, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
