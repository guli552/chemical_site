import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../locales/en/translation.json';
import ru from '../locales/ru/translation.json';
import tk from '../locales/tk/translation.json';

export const LANGS = ['tk', 'ru', 'en'] as const;
const saved = localStorage.getItem('lang');

i18n.use(initReactI18next).init({
  resources: { tk: { translation: tk }, ru: { translation: ru }, en: { translation: en } },
  lng: saved && (LANGS as readonly string[]).includes(saved) ? saved : 'tk',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (l) => { localStorage.setItem('lang', l); document.documentElement.lang = l; });
document.documentElement.lang = i18n.language;
export default i18n;
