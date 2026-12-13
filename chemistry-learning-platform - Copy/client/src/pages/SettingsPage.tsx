import { BookOpen, Layers, Moon, Sun, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useSavePrefs } from '../components/Controls';
import { PageHeader } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LANGS } from '../i18n';
import { Lang, Theme } from '../types';

const opt = (on: boolean) => `flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${on
  ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200'
  : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'}`;

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  const save = useSavePrefs();
  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <div className="grid max-w-3xl gap-6">
        <section className="card p-6">
          <h2 className="text-lg font-semibold">{t('settings.language')}</h2>
          <p className="mb-4 text-sm text-slate-500">{t('settings.languageDesc')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {LANGS.map((l) => <button key={l} className={opt(i18n.language === l)} onClick={() => { i18n.changeLanguage(l); save({ language: l as Lang }); }}>{t(`languages.${l}`)}</button>)}
          </div>
        </section>
        <section className="card p-6">
          <h2 className="text-lg font-semibold">{t('settings.theme')}</h2>
          <p className="mb-4 text-sm text-slate-500">{t('settings.themeDesc')}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['light', 'dark'] as Theme[]).map((m) => (
              <button key={m} className={opt(theme === m)} onClick={() => { setTheme(m); save({ theme: m }); }}>
                {m === 'light' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{t(`theme.${m}`)}
              </button>))}
          </div>
        </section>
        {user?.role === 'ADMIN' && (
          <section className="card p-6">
            <h2 className="mb-4 text-lg font-semibold">{t('settings.adminTools')}</h2>
            <div className="flex flex-wrap gap-3">
              <Link to="/admin/students" className="btn-ghost"><Users className="h-4 w-4" />{t('nav.students')}</Link>
              <Link to="/admin/categories" className="btn-ghost"><Layers className="h-4 w-4" />{t('nav.categoryManagement')}</Link>
              <Link to="/admin/topics" className="btn-ghost"><BookOpen className="h-4 w-4" />{t('nav.topicManagement')}</Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
