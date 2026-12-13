import { ChevronRight, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { StudentRow } from '../../types';
import { fmtDate, fmtDateTime } from '../../utils/helpers';

export default function UserManagement() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  useEffect(() => { const h = setTimeout(() => setQ(search), 300); return () => clearTimeout(h); }, [search]);
  const { data, loading } = useAsync(() => api.get<{ students: StudentRow[] }>(`/admin/students?search=${encodeURIComponent(q)}&status=${status}`), [q, status]);

  const filters = [['all', t('common.all')], ['active', t('common.active')], ['inactive', t('common.inactive')], ['not_started', t('students.filterNotStarted')]];
  return (
    <>
      <PageHeader title={t('students.title')} subtitle={t('students.subtitle')} />
      <div className="card mb-5 flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder={t('students.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filters.map(([k, label]) => (
            <button key={k} onClick={() => setStatus(k)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${status === k ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300'}`}>{label}</button>))}
        </div>
      </div>
      <div className="card overflow-hidden">
        {loading && !data ? <PageLoader /> : !data || data.students.length === 0
          ? <EmptyState icon={Users} title={t('students.empty')} text={t('students.emptyText')} />
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-slate-100 dark:border-white/10"><tr>
                  <th className="th">{t('students.colName')}</th><th className="th">{t('students.colRegistered')}</th><th className="th">{t('students.colLastLogin')}</th>
                  <th className="th">{t('students.colActivity')}</th><th className="th">{t('students.colProgress')}</th><th className="th">{t('students.colStatus')}</th><th className="th" />
                </tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                  {data.students.map((s) => (
                    <tr key={s.id} className="transition hover:bg-slate-50 dark:hover:bg-white/5">
                      <td className="td"><Link to={`/admin/students/${s.id}`} className="font-semibold hover:text-violet-600 dark:hover:text-cyan-300">{s.fullName}</Link><div className="text-xs text-slate-500">@{s.username}</div></td>
                      <td className="td">{fmtDate(s.createdAt, i18n.language)}</td>
                      <td className="td">{fmtDateTime(s.lastLoginAt, i18n.language)}</td>
                      <td className="td">{s.activityCount}</td>
                      <td className="td">{s.completedCount}/{s.startedCount}</td>
                      <td className="td"><span className={`badge ${s.isActive ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{s.isActive ? t('common.active') : t('common.inactive')}</span></td>
                      <td className="td text-right"><Link to={`/admin/students/${s.id}`} className="btn-icon inline-flex" title={t('students.details')}><ChevronRight className="h-4 w-4" /></Link></td>
                    </tr>))}
                </tbody>
              </table>
            </div>)}
      </div>
    </>
  );
}
