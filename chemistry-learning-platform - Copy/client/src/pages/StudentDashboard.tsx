import { Activity, CalendarCheck, CheckCircle2, FlaskConical, Layers, TrendingUp, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../components/CategoryCard';
import { EmptyState, PageLoader, StatCard } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { api } from '../services/api';
import { Category } from '../types';
import { fmtDate } from '../utils/helpers';

export default function StudentDashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { data, loading } = useAsync(async () => {
    const [cats, recent, prog] = await Promise.all([
      api.get<{ categories: Category[] }>('/categories'), api.get<{ categories: Category[] }>('/categories/recent'),
      api.get<{ stats: { categories: number; started: number; completed: number; activeDays: number } }>('/me/progress'),
    ]);
    return { cats: cats.categories, recent: recent.categories, stats: prog.stats };
  }, []);
  if (loading || !data) return <PageLoader />;
  const { cats, recent, stats } = data;

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-violet-600 to-cyan-500 p-6 text-white shadow-xl shadow-violet-500/20 sm:p-10">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <FlaskConical className="absolute -bottom-6 right-6 h-40 w-40 rotate-12 text-white/10" />
        <h1 className="relative text-2xl font-extrabold !text-white sm:text-4xl">{t('student.welcome', { name: user?.fullName.split(' ')[0] })}</h1>
        <p className="relative mt-2 max-w-xl text-white/85">{t('student.welcomeSub')}</p>
        <Link to="/categories" className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 shadow transition hover:bg-violet-50">
          <Layers className="h-4 w-4" />{t('student.browse')}
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Layers} label={t('student.statCategories')} value={stats.categories} tone="violet" />
        <StatCard icon={Activity} label={t('student.statStarted')} value={stats.started} tone="cyan" />
        <StatCard icon={CheckCircle2} label={t('student.statCompleted')} value={stats.completed} tone="teal" />
        <StatCard icon={CalendarCheck} label={t('student.statActiveDays')} value={stats.activeDays} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><TrendingUp className="h-5 w-5 text-violet-500" />{t('student.progressTitle')}</h2>
          {stats.started === 0
            ? <EmptyState icon={TrendingUp} title={t('student.progressEmpty')} text={t('student.progressStatsEmpty')} />
            : <p className="py-6 text-sm">{t('student.statStarted')}: <b>{stats.started}</b> · {t('student.statCompleted')}: <b>{stats.completed}</b></p>}
        </section>
        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><UserRound className="h-5 w-5 text-violet-500" />{t('student.profileCard')}</h2>
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 text-xl font-bold text-white">{user?.fullName.charAt(0).toUpperCase()}</div>
            <div className="min-w-0"><div className="truncate font-semibold">{user?.fullName}</div><div className="truncate text-sm text-slate-500">@{user?.username}</div></div>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">{t('auth.email')}</dt><dd className="truncate pl-3">{user?.email || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">{t('student.joined')}</dt><dd>{fmtDate(user?.createdAt ?? null, i18n.language)}</dd></div>
          </dl>
        </section>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">{t('student.recent')}</h2>
        {recent.length === 0
          ? <div className="card"><EmptyState icon={FlaskConical} title={t('student.recentEmpty')} /></div>
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{recent.map((c) => <CategoryCard key={c.id} c={c} />)}</div>}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('student.available')}</h2>
          {cats.length > 0 && <Link to="/categories" className="text-sm font-semibold text-violet-600 hover:underline dark:text-cyan-300">{t('student.viewAll')}</Link>}
        </div>
        {cats.length === 0
          ? <div className="card"><EmptyState icon={Layers} title={t('student.noCategories')} /></div>
          : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cats.slice(0, 4).map((c) => <CategoryCard key={c.id} c={c} />)}</div>}
      </section>
    </div>
  );
}
