import { BarChart3, BookOpen, FlaskConical, Layers, LayoutDashboard, LogOut, LucideIcon, Menu, Settings, TrendingUp, UserRound, Users, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LanguageSwitcher, ThemeToggle } from '../components/Controls';
import { Logo } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

type Item = { to: string; icon: LucideIcon; label: string; end?: boolean };

export default function AppLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === 'ADMIN';

  const items: Item[] = isAdmin
    ? [
        { to: '/admin', icon: LayoutDashboard, label: t('nav.dashboard'), end: true },
        { to: '/admin/students', icon: Users, label: t('nav.students') },
        { to: '/admin/analytics', icon: BarChart3, label: t('nav.analytics') },
        { to: '/admin/categories', icon: Layers, label: t('nav.categoryManagement') },
        { to: '/admin/topics', icon: BookOpen, label: t('nav.topicManagement') },
        { to: '/admin/profile', icon: UserRound, label: t('nav.profile') },
        { to: '/admin/settings', icon: Settings, label: t('nav.settings') },
      ]
    : [
        { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
        { to: '/categories', icon: FlaskConical, label: t('nav.categories') },
        { to: '/progress', icon: TrendingUp, label: t('nav.progress') },
        { to: '/profile', icon: UserRound, label: t('nav.profile') },
        { to: '/settings', icon: Settings, label: t('nav.settings') },
      ];

  const doLogout = async () => { await logout(); nav('/login'); };
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive
      ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-md shadow-violet-500/25'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`;

  const sidebar = (
    <div className="flex h-full flex-col p-4">
      <div className="mb-6 flex items-center justify-between px-1">
        <Logo />
        <button className="btn-icon lg:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
      </div>
      {isAdmin && <div className="mb-2 px-3.5 text-xs font-semibold uppercase tracking-wider text-slate-400">{t('nav.admin')}</div>}
      <nav className="flex-1 space-y-1">
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className={link} onClick={() => setOpen(false)}><i.icon className="h-[18px] w-[18px]" />{i.label}</NavLink>
        ))}
      </nav>
      <button onClick={doLogout} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10">
        <LogOut className="h-[18px] w-[18px]" />{t('nav.logout')}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white dark:border-white/10 dark:bg-ink-900 lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-white transition-transform dark:bg-ink-900 lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>{sidebar}</aside>

      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-ink-950/80 sm:px-8">
        <button className="btn-icon lg:hidden" onClick={() => setOpen(true)} aria-label={t('common.menu')}><Menu className="h-5 w-5" /></button>
        <div className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <LanguageSwitcher /><ThemeToggle />
          <div className="ml-1 hidden items-center gap-2.5 rounded-xl border border-slate-200 py-1 pl-1 pr-3 dark:border-white/10 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">{user?.fullName.charAt(0).toUpperCase()}</div>
            <div className="leading-tight"><div className="max-w-[10rem] truncate text-sm font-semibold">{user?.fullName}</div><div className="text-xs text-slate-500">{t(`roles.${user?.role}`)}</div></div>
          </div>
        </div>
      </header>
      <main key={loc.pathname} className="mx-auto max-w-7xl animate-rise p-4 sm:p-8"><Outlet /></main>
    </div>
  );
}
