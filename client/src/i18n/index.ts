import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import ar from './locales/ar.json';
import en from './locales/en.json';

export type SupportedLanguage = 'ar' | 'en';

export function applyDocumentDirection(lang: string) {
  const normalized: SupportedLanguage = lang?.startsWith('en') ? 'en' : 'ar';
  document.documentElement.lang = normalized === 'ar' ? 'ar-EG' : 'en-US';
  document.documentElement.dir = normalized === 'ar' ? 'rtl' : 'ltr';
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: ar },
      en: { translation: en },
    },
    fallbackLng: 'ar',
    supportedLngs: ['ar', 'en'],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'sadat_lang',
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (_lngs, _ns, key) => {
      if (import.meta.env.DEV) {
        console.warn(`[i18n] Missing translation key: ${key}`);
      }
    },
  });

applyDocumentDirection(i18n.language);
i18n.on('languageChanged', applyDocumentDirection);

export default i18n;
