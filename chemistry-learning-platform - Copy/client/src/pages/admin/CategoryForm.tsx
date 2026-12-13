import { ArrowLeft, ImagePlus, Save, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Field, PageHeader, PageLoader, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useErrorText } from '../../hooks/useErrorText';
import { LANGS } from '../../i18n';
import { api } from '../../services/api';
import { Category, Lang } from '../../types';

type Tr = Record<Lang, { name: string; description: string }>;
const blank = (): Tr => ({ tk: { name: '', description: '' }, ru: { name: '', description: '' }, en: { name: '', description: '' } });

// One form for both "Create Category" and "Edit Category".
export default function CategoryForm() {
  const { id } = useParams();
  const editing = !!id;
  const { t } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const err = useErrorText();
  const [tr, setTr] = useState<Tr>(blank());
  const [tab, setTab] = useState<Lang>('tk');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isPublished, setPublished] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState<Lang[]>([]);

  useEffect(() => {
    if (!id) return;
    api.get<{ category: Category }>(`/admin/categories/${id}`).then(({ category }) => {
      const x = blank();
      LANGS.forEach((l) => { x[l] = { name: category.translations[l]?.name ?? '', description: category.translations[l]?.description ?? '' }; });
      setTr(x); setImageUrl(category.imageUrl); setPublished(category.isPublished);
    }).catch((e) => setError(err.text(e))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setUploading(true); setError('');
    try { const fd = new FormData(); fd.append('image', file); setImageUrl((await api.upload<{ url: string }>('/admin/upload', fd)).url); }
    catch (ex) { setError(err.text(ex)); } finally { setUploading(false); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('');
    const miss = LANGS.filter((l) => !tr[l].name.trim());
    setMissing(miss);
    if (miss.length) { setTab(miss[0]); return setError(t('errors.name_required')); }
    setBusy(true);
    try {
      const body = { translations: tr, imageUrl, isPublished };
      if (editing) await api.put(`/admin/categories/${id}`, body); else await api.post('/admin/categories', body);
      toast(editing ? t('common.saved') : t('common.created')); nav('/admin/categories');
    } catch (ex) { setError(err.text(ex)); } finally { setBusy(false); }
  };

  if (loading) return <PageLoader />;
  return (
    <>
      <Link to="/admin/categories" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300"><ArrowLeft className="h-4 w-4" />{t('catAdmin.title')}</Link>
      <PageHeader title={editing ? t('catAdmin.editTitle') : t('catAdmin.createTitle')} />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
        <div className="card space-y-5 p-6">
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
            {LANGS.map((l) => (
              <button type="button" key={l} onClick={() => setTab(l)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === l ? 'bg-white shadow dark:bg-ink-600' : 'text-slate-500'} ${missing.includes(l) ? 'text-rose-500' : ''}`}>{t(`languages.${l}`)}{missing.includes(l) ? ' *' : ''}</button>))}
          </div>
          <Field label={`${t('catAdmin.name')} (${l2(tab)})`}><input className="input" value={tr[tab].name} maxLength={120} onChange={(e) => setTr({ ...tr, [tab]: { ...tr[tab], name: e.target.value } })} /></Field>
          <Field label={`${t('catAdmin.description')} (${l2(tab)})`}><textarea className="input min-h-[140px]" maxLength={2000} value={tr[tab].description} onChange={(e) => setTr({ ...tr, [tab]: { ...tr[tab], description: e.target.value } })} /></Field>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <div className="label">{t('catAdmin.image')}</div>
            <div className="flex h-40 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-white/15 dark:bg-ink-900">
              {imageUrl ? <img src={imageUrl} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-8 w-8 text-slate-400" />}
            </div>
            <div className="mt-3 flex gap-2">
              <label className="btn-ghost flex-1 cursor-pointer">{uploading ? <Spinner className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}{uploading ? t('catAdmin.uploading') : t('catAdmin.uploadImage')}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={upload} /></label>
              {imageUrl && <button type="button" className="btn-ghost" onClick={() => setImageUrl(null)} title={t('common.remove')}><X className="h-4 w-4" /></button>}
            </div>
            <p className="mt-2 text-xs text-slate-500">{t('catAdmin.imageHint')}</p>
          </div>
          <div className="card p-6">
            <div className="label">{t('catAdmin.visibility')}</div>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600" checked={isPublished} onChange={(e) => setPublished(e.target.checked)} />
              <span><b>{t('catAdmin.published')}</b><br /><span className="text-slate-500">{t('catAdmin.publishedDesc')}</span></span>
            </label>
          </div>
          <div className="flex gap-3">
            <button className="btn-primary flex-1" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{t('common.save')}</button>
            <Link to="/admin/categories" className="btn-ghost">{t('common.cancel')}</Link>
          </div>
        </div>
      </form>
    </>
  );
}
const l2 = (l: string) => l.toUpperCase();
