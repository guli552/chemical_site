import { Trophy, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChartCard, DayAreaChart, DayBarChart, ProgressBars } from '../../components/Charts';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { DayPoint } from '../../types';
import { fmtDate } from '../../utils/helpers';

interface Analytics {
  registrations: DayPoint[]; activity: DayPoint[];
  progress: { completed: number; inProgress: number; notStarted: number };
  mostActive: { id: number; fullName: string; username: string; events: number }[];
  notStarted: { id: number; fullName: string; username: string; createdAt: string }[];
}

export default function AdminAnalytics() {
  const { t, i18n } = useTranslation();
  const { data, loading } = useAsync(() => api.get<Analytics>('/admin/analytics'), []);
  if (loading || !data) return <PageLoader />;
  const sum = (d: DayPoint[]) => d.reduce((x, y) => x + y.count, 0);
  const p = data.progress;
  const bars = [
    { name: t('analytics.completed'), value: p.completed, color: '#14b8a6' },
    { name: t('analytics.inProgress'), value: p.inProgress, color: '#8b5cf6' },
    { name: t('analytics.notStartedLabel'), value: p.notStarted, color: '#94a3b8' },
  ];
  return (
    <>
      <PageHeader title={t('analytics.title')} subtitle={t('analytics.subtitle')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={t('analytics.registrationsChart')} empty={sum(data.registrations) === 0}><DayAreaChart data={data.registrations} /></ChartCard>
        <ChartCard title={t('analytics.activityChart')} empty={sum(data.activity) === 0}><DayBarChart data={data.activity} color="#22d3ee" /></ChartCard>
        <ChartCard title={t('analytics.progressOverview')} empty={bars.every((b) => b.value === 0)}><ProgressBars data={bars} /></ChartCard>

        <section className="card p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold"><Trophy className="h-4 w-4 text-amber-500" />{t('analytics.mostActive')}</h3>
          {data.mostActive.length === 0 ? <EmptyState title={t('analytics.mostActiveEmpty')} /> : (
            <ol className="space-y-1">{data.mostActive.map((s, i) => (
              <li key={s.id}><Link to={`/admin/students/${s.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50 dark:hover:bg-white/5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-xs font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">{i + 1}</span>
                <span className="flex-1 truncate font-medium">{s.fullName}<span className="ml-2 text-xs text-slate-500">@{s.username}</span></span>
                <span className="text-sm text-slate-500">{s.events} {t('common.events')}</span>
              </Link></li>))}</ol>)}
        </section>

        <section className="card p-5 lg:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 font-semibold"><UserX className="h-4 w-4 text-slate-400" />{t('analytics.notStarted')}</h3>
          {data.notStarted.length === 0 ? <EmptyState title={t('analytics.notStartedEmpty')} /> : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{data.notStarted.map((s) => (
              <Link key={s.id} to={`/admin/students/${s.id}`} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">
                <span className="truncate font-medium">{s.fullName}</span><span className="text-xs text-slate-500">{fmtDate(s.createdAt, i18n.language)}</span>
              </Link>))}</div>)}
        </section>
      </div>
    </>
  );
}
