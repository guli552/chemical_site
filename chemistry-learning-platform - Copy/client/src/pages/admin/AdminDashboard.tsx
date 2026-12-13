import { BookOpen, CheckCircle2, Layers, TrendingUp, UserCheck, UserPlus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChartCard, DayAreaChart, DayBarChart } from '../../components/Charts';
import { PageHeader, PageLoader, StatCard } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { DayPoint } from '../../types';

interface Stats { totalStudents: number; activeStudents: number; totalCategories: number; publishedCategories: number; completedActivities: number; newStudents7d: number }
interface Analytics { registrations: DayPoint[]; activity: DayPoint[] }

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { data, loading } = useAsync(async () => {
    const [s, a] = await Promise.all([api.get<Stats>('/admin/stats'), api.get<Analytics>('/admin/analytics')]);
    return { s, a };
  }, []);
  if (loading || !data) return <PageLoader />;
  const { s, a } = data;
  const sum = (d: DayPoint[]) => d.reduce((x, y) => x + y.count, 0);
  return (
    <>
      <PageHeader title={t('admin.dashboard')} subtitle={t('admin.dashboardSub')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Users} label={t('admin.totalStudents')} value={s.totalStudents} tone="violet" />
        <StatCard icon={UserCheck} label={t('admin.activeStudents')} value={s.activeStudents} hint={t('admin.activeStudentsHint')} tone="teal" />
        <StatCard icon={Layers} label={t('admin.totalCategories')} value={s.totalCategories} hint={t('admin.publishedHint', { count: s.publishedCategories })} tone="cyan" />
        <StatCard icon={CheckCircle2} label={t('admin.completedActivities')} value={s.completedActivities} tone="amber" />
        <StatCard icon={UserPlus} label={t('admin.newStudents')} value={s.newStudents7d} hint={t('admin.newStudentsHint')} tone="violet" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title={t('admin.registrations')} hint={t('admin.registrationsHint')} empty={sum(a.registrations) === 0}><DayAreaChart data={a.registrations} /></ChartCard>
        <ChartCard title={t('admin.activityOverview')} hint={t('admin.activityHint')} empty={sum(a.activity) === 0}><DayBarChart data={a.activity} /></ChartCard>
      </div>
      <section className="card mt-6 p-6">
        <h2 className="mb-4 text-lg font-semibold">{t('admin.quickActions')}</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/students" className="btn-ghost"><Users className="h-4 w-4" />{t('admin.manageStudents')}</Link>
          <Link to="/admin/categories" className="btn-ghost"><Layers className="h-4 w-4" />{t('admin.manageCategories')}</Link>
          <Link to="/admin/topics" className="btn-ghost"><BookOpen className="h-4 w-4" />{t('nav.topicManagement')}</Link>
          <Link to="/admin/analytics" className="btn-ghost"><TrendingUp className="h-4 w-4" />{t('admin.viewAnalytics')}</Link>
        </div>
      </section>
    </>
  );
}
