import { Category, Lang, Topic } from '../types';

// Pick the category text in the current language, fall back to the other languages.
export function localize(c: Category, lang: string) {
  const order = [lang, 'tk', 'en', 'ru'] as Lang[];
  for (const l of order) { const t = c.translations[l]; if (t?.name) return t; }
  return { name: '—', description: '' };
}

export function localizeTopic(t: Topic, lang: string) {
  const order = [lang, 'tk', 'en', 'ru'] as Lang[];
  for (const l of order) {
    const tr = t.translations[l];
    if (tr?.title) return tr;
  }
  return { title: '—', summary: '' };
}

export function localizeCategoryName(
  translations: Partial<Record<Lang, { name: string }>> | undefined,
  lang: string,
  fallback?: string,
) {
  if (!translations) return fallback || '—';
  const order = [lang, 'tk', 'en', 'ru'] as Lang[];
  for (const l of order) {
    if (translations[l]?.name) return translations[l]!.name;
  }
  return fallback || '—';
}

export function localizeTitle(titles: Partial<Record<Lang, string>>, lang: string) {
  return titles[lang as Lang] || titles.tk || titles.en || titles.ru || '—';
}
export const fmtDate = (iso: string | null, lang: string) =>
  iso ? new Date(iso).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB') : '—';
export const fmtDateTime = (iso: string | null, lang: string) =>
  iso ? new Date(iso).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—';
export const shortDay = (d: string) => d.slice(5).replace('-', '/');