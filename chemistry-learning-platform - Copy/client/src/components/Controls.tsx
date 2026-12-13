import { Globe, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LANGS } from '../i18n';
import { api } from '../services/api';
import { Lang, Theme } from '../types';

// Saves the choice to the account (when logged in) – the browser always remembers it too.
export function useSavePrefs() {
  const { user } = useAuth();
  return (p: { language?: Lang; theme?: Theme }) => { if (user) api.put('/me/preferences', p).catch(() => {}); };
}

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const save = useSavePrefs();
  return (
    <div className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5 ${className}`} role="group" aria-label={t('languages.label')}>
      <Globe className="ml-1.5 h-4 w-4 text-slate-400" />
      {LANGS.map((l) => (
        <button key={l} onClick={() => { i18n.changeLanguage(l); save({ language: l }); }}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition ${i18n.language === l ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}
          title={t(`languages.${l}`)}>{l}</button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const save = useSavePrefs();
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button onClick={() => { setTheme(next); save({ theme: next }); }} title={t('theme.switch')} aria-label={t('theme.switch')}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:text-violet-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-cyan-300">
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
