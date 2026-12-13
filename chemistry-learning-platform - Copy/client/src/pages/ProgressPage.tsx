import { Activity, CheckCircle2, Rocket, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState, PageHeader, PageLoader, StatCard } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { api } from '../services/api';
import { ProgressItem } from '../types';
import { fmtDate, localizeTitle } from '../utils/helpers';

export default function ProgressPage() {
  const { t, i18n } = useTranslation();
  const { data, loading } = useAsync(() => api.get<{ stats: { started: number; inProgress: number; completed: number }; items: ProgressItem[] }>('/me/progress'), []);
  if (loading || !data) return <PageLoader />;
  const { stats, items } = data;
  return (
    <>
      <PageHeader title={t('progress.title')} subtitle={t('progress.subtitle')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Rocket} label={t('progress.started')} value={stats.started} tone="violet" />
        <StatCard icon={Activity} label={t('progress.inProgress')} value={stats.inProgress} tone="cyan" />
        <StatCard icon={CheckCircle2} label={t('progress.completed')} value={stats.completed} tone="teal" />
      </div>
      <div className="card mt-6 overflow-hidden">
        {items.length === 0
          ? <EmptyState icon={TrendingUp} title={t('progress.emptyTitle')} text={t('progress.emptyText')} />
          : <ul className="divide-y divide-slate-100 dark:divide-white/10">{items.map((i) => (
              <li key={i.topicId} className="flex items-center justify-between gap-4 px-6 py-4">
                <div><div className="font-medium">{localizeTitle(i.titles, i18n.language)}</div><div className="text-xs text-slate-500">{fmtDate(i.lastAccessedAt, i18n.language)}</div></div>
                <div className="flex w-40 items-center gap-2"><div className="h-2 flex-1 rounded-full bg-slate-100 dark:bg-white/10"><div className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${i.percent}%` }} /></div><span className="text-xs">{i.percent}%</span></div>
              </li>))}</ul>}
      </div>
    </>
  );
}
