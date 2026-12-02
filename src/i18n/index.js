import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ar from './locales/ar.json';
import tr from './locales/tr.json';

export const LANGUAGES = [
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'tr', label: 'Türkçe', dir: 'ltr' },
];

export const LOCALE_CODES = LANGUAGES.map((l) => l.code);

const STORAGE_KEY = 'hedix.lang';

export function applyLanguage(code, doc = document) {
  const lang = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  doc.documentElement.lang = lang.code;
  doc.documentElement.dir = lang.dir;
}

function initialLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.code === stored)) return stored;
  } catch {
    /* ignore */
  }
  const browser = (typeof navigator !== 'undefined' && navigator.language) || 'en';
  const short = browser.slice(0, 2).toLowerCase();
  return LANGUAGES.some((l) => l.code === short) ? short : 'en';
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar }, tr: { translation: tr } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

applyLanguage(i18n.language);
i18n.on('languageChanged', (code) => {
  applyLanguage(code);
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
});

export default i18n;
