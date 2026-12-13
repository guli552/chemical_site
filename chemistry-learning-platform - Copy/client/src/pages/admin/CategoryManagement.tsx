import { ArrowDown, ArrowUp, Eye, EyeOff, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CategoryImage } from '../../components/CategoryCard';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useErrorText } from '../../hooks/useErrorText';
import { api } from '../../services/api';
import { Category } from '../../types';
import { localize } from '../../utils/helpers';

export default function CategoryManagement() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const err = useErrorText();
  const { data, loading, reload } = useAsync(() => api.get<{ categories: Category[] }>('/admin/categories'), []);
  if (loading && !data) return <PageLoader />;
  const list = data?.categories ?? [];

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) toast(ok); reload(); } catch (e) { toast(err.text(e), 'error'); }
  };
  const move = (i: number, d: number) => {
    const ids = list.map((c) => c.id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    run(() => api.put('/admin/categories/reorder', { ids }));
  };
  const remove = (c: Category) => { if (window.confirm(t('catAdmin.deleteConfirm'))) run(() => api.del(`/admin/categories/${c.id}`), t('common.deleted')); };

  return (
    <>
      <PageHeader title={t('catAdmin.title')} subtitle={t('catAdmin.subtitle')} actions={<Link to="/admin/categories/new" className="btn-primary"><Plus className="h-4 w-4" />{t('catAdmin.new')}</Link>} />
      <div className="card overflow-hidden">
        {list.length === 0
          ? <EmptyState icon={Layers} title={t('catAdmin.empty')} text={t('catAdmin.emptyText')} action={<Link to="/admin/categories/new" className="btn-primary"><Plus className="h-4 w-4" />{t('catAdmin.new')}</Link>} />
          : <ul className="divide-y divide-slate-100 dark:divide-white/10">{list.map((c, i) => {
              const tr = localize(c, i18n.language);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
                  <div className="flex flex-col">
                    <button className="btn-icon h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} title={t('catAdmin.moveUp')}><ArrowUp className="h-4 w-4" /></button>
                    <button className="btn-icon h-7 w-7" disabled={i === list.length - 1} onClick={() => move(i, 1)} title={t('catAdmin.moveDown')}><ArrowDown className="h-4 w-4" /></button>
                  </div>
                  <CategoryImage c={c} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{tr.name}</div>
                    <div className="truncate text-sm text-slate-500">{tr.description || '—'}</div>
                  </div>
                  <span className={`badge ${c.isPublished ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{c.isPublished ? t('catAdmin.published') : t('catAdmin.hidden')}</span>
                  <div className="flex gap-1">
                    <button className="btn-icon" title={c.isPublished ? t('catAdmin.hide') : t('catAdmin.show')} onClick={() => run(() => api.patch(`/admin/categories/${c.id}/visibility`, { isPublished: !c.isPublished }), t('common.saved'))}>{c.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                    <Link to={`/admin/categories/${c.id}/edit`} className="btn-icon" title={t('common.edit')}><Pencil className="h-4 w-4" /></Link>
                    <button className="btn-icon hover:!text-rose-600" title={t('common.delete')} onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>);
            })}</ul>}
      </div>
    </>
  );
}
