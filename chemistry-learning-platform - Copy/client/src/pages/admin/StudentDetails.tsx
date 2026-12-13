import { ArrowLeft, Activity, CheckCircle2, Power, Rocket, Save, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChartCard, DayAreaChart } from '../../components/Charts';
import { Alert, EmptyState, Field, PageLoader, Spinner, StatCard } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useErrorText } from '../../hooks/useErrorText';
import { api } from '../../services/api';
import { DayPoint, ProgressItem } from '../../types';
import { fmtDate, fmtDateTime, localizeTitle } from '../../utils/helpers';

interface Details {
  student: { id: number; fullName: string; username: string; email: string | null; isActive: boolean; createdAt: string; lastLoginAt: string | null };
  stats: { started: number; completed: number; inProgress: number; activityCount: number };
  progress: ProgressItem[];
  recentActivity: { id: string; action: string; createdAt: string }[];
  activityByDay: DayPoint[];
}

export default function StudentDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const err = useErrorText();
  const { data, loading, error, reload } = useAsync(() => api.get<Details>(`/admin/students/${id}`), [id]);
  const [f, setF] = useState({ fullName: '', username: '', email: '', isActive: true, newPassword: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setF({ fullName: data.student.fullName, username: data.student.username, email: data.student.email ?? '', isActive: data.student.isActive, newPassword: '' });
  }, [data]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <div className="card"><EmptyState title={t('errors.not_found')} action={<Link to="/admin/students" className="btn-ghost">{t('common.back')}</Link>} /></div>;
  const { student, stats } = data;

  const save = async (e: FormEvent, override?: Partial<typeof f>) => {
    e.preventDefault(); setErrors({}); setGeneral('');
    const body = { ...f, ...override };
    setBusy(true);
    try { await api.patch(`/admin/students/${id}`, body); toast(t('common.saved')); reload(); }
    catch (ex) { const fe = err.fieldErrors(ex); Object.keys(fe).length ? setErrors(fe) : setGeneral(err.text(ex)); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(t('students.deleteConfirm'))) return;
    try { await api.del(`/admin/students/${id}`); toast(t('common.deleted')); nav('/admin/students'); } catch (ex) { toast(err.text(ex), 'error'); }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/students" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300"><ArrowLeft className="h-4 w-4" />{t('students.title')}</Link>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 text-2xl font-bold text-white">{student.fullName.charAt(0).toUpperCase()}</div>
          <div>
            <h1 className="text-2xl font-bold">{student.fullName}</h1>
            <div className="text-sm text-slate-500">@{student.username} · {t('students.colRegistered')}: {fmtDate(student.createdAt, i18n.language)} · {t('students.colLastLogin')}: {fmtDateTime(student.lastLoginAt, i18n.language)}</div>
          </div>
        </div>
        <span className={`badge ${student.isActive ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{student.isActive ? t('common.active') : t('common.inactive')}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Rocket} label={t('students.started')} value={stats.started} tone="violet" />
        <StatCard icon={Activity} label={t('progress.inProgress')} value={stats.inProgress} tone="cyan" />
        <StatCard icon={CheckCircle2} label={t('students.completed')} value={stats.completed} tone="teal" />
        <StatCard icon={Activity} label={t('students.activities')} value={stats.activityCount} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title={t('students.activityChart')} empty={data.activityByDay.every((d) => d.count === 0)}><DayAreaChart data={data.activityByDay} color="#22d3ee" /></ChartCard>
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 font-semibold dark:border-white/10">{t('students.progressList')}</div>
          {data.progress.length === 0 ? <EmptyState title={t('students.progressEmpty')} /> : (
            <ul className="divide-y divide-slate-100 dark:divide-white/10">{data.progress.map((p) => (
              <li key={p.topicId} className="flex items-center justify-between px-5 py-3 text-sm"><span>{localizeTitle(p.titles, i18n.language)}</span><span className="font-semibold">{p.percent}%</span></li>))}</ul>)}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-4 p-6" noValidate>
          <h2 className="text-lg font-semibold">{t('students.editStudent')}</h2>
          {general && <Alert>{general}</Alert>}
          <Field label={t('auth.fullName')} error={errors.fullName}><input className="input" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('auth.username')} error={errors.username}><input className="input" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
            <Field label={`${t('auth.email')} (${t('common.optional')})`} error={errors.email}><input className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          </div>
          <Field label={t('students.resetPassword')} error={errors.newPassword} hint={t('students.resetPasswordHint')}><input className="input" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-violet-600" />{t('students.accountActive')}</label>
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{t('common.save')}</button>
            <button type="button" className="btn-ghost" onClick={(e) => save(e as unknown as FormEvent, { isActive: !student.isActive })}><Power className="h-4 w-4" />{student.isActive ? t('students.deactivate') : t('students.activate')}</button>
            <button type="button" className="btn-danger ml-auto" onClick={remove}><Trash2 className="h-4 w-4" />{t('students.deleteStudent')}</button>
          </div>
        </form>
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4 font-semibold dark:border-white/10">{t('students.recentActivity')}</div>
          {data.recentActivity.length === 0 ? <EmptyState title={t('students.activityEmpty')} /> : (
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-white/10">{data.recentActivity.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-5 py-3 text-sm"><span>{t(`activity.${a.action}`, { defaultValue: a.action })}</span><span className="text-xs text-slate-500">{fmtDateTime(a.createdAt, i18n.language)}</span></li>))}</ul>)}
        </section>
      </div>
    </div>
  );
}
