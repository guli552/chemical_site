import { ArrowLeft, Save } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Field, PageHeader, PageLoader, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useErrorText } from '../../hooks/useErrorText';
import { LANGS } from '../../i18n';
import { api } from '../../services/api';
import { Category, Lang, Topic } from '../../types';

type Tr = Record<Lang, { title: string; summary: string }>;
const blank = (): Tr => ({
  tk: { title: '', summary: '' },
  ru: { title: '', summary: '' },
  en: { title: '', summary: '' },
});

export default function TopicForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const editing = !!id;
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const err = useErrorText();

  const [tr, setTr] = useState<Tr>(blank());
  const [tab, setTab] = useState<Lang>('tk');
  const [categoryId, setCategoryId] = useState<number | ''>(
    searchParams.get('categoryId') ? Number(searchParams.get('categoryId')) : '',
  );
  const [isPublished, setPublished] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState<Lang[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cats = await api.get<{ categories: Category[] }>('/admin/categories');
        if (cancelled) return;
        setCategories(cats.categories);
        if (id) {
          const { topic } = await api.get<{ topic: Topic }>(`/admin/topics/${id}`);
          if (cancelled) return;
          const x = blank();
          LANGS.forEach((l) => {
            x[l] = {
              title: topic.translations[l]?.title ?? '',
              summary: topic.translations[l]?.summary ?? '',
            };
          });
          setTr(x);
          setCategoryId(topic.categoryId);
          setPublished(topic.isPublished);
        } else if (!searchParams.get('categoryId') && cats.categories.length === 1) {
          setCategoryId(cats.categories[0].id);
        }
      } catch (e) {
        if (!cancelled) setError(err.text(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const miss = LANGS.filter((l) => !tr[l].title.trim());
    setMissing(miss);
    if (miss.length) {
      setTab(miss[0]);
      return setError(t('errors.name_required'));
    }
    if (!categoryId) return setError(t('topicAdmin.categoryRequired'));
    setBusy(true);
    try {
      const body = {
        categoryId: Number(categoryId),
        translations: tr,
        isPublished,
      };
      if (editing) await api.put(`/admin/topics/${id}`, body);
      else await api.post('/admin/topics', body);
      toast(editing ? t('common.saved') : t('common.created'));
      nav('/admin/topics');
    } catch (ex) {
      setError(err.text(ex));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;

  const catLabel = (c: Category) =>
    c.translations[i18n.language as Lang]?.name ||
    c.translations.tk?.name ||
    c.translations.en?.name ||
    c.translations.ru?.name ||
    `#${c.id}`;

  return (
    <>
      <Link
        to="/admin/topics"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('topicAdmin.title')}
      </Link>
      <PageHeader title={editing ? t('topicAdmin.editTitle') : t('topicAdmin.createTitle')} />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
        <div className="card space-y-5 p-6">
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
            {LANGS.map((l) => (
              <button
                type="button"
                key={l}
                onClick={() => setTab(l)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  tab === l ? 'bg-white shadow dark:bg-ink-600' : 'text-slate-500'
                } ${missing.includes(l) ? 'text-rose-500' : ''}`}
              >
                {t(`languages.${l}`)}
                {missing.includes(l) ? ' *' : ''}
              </button>
            ))}
          </div>
          <Field label={`${t('topicAdmin.topicTitle')} (${tab.toUpperCase()})`}>
            <input
              className="input"
              value={tr[tab].title}
              maxLength={200}
              onChange={(e) => setTr({ ...tr, [tab]: { ...tr[tab], title: e.target.value } })}
            />
          </Field>
          <Field label={`${t('topicAdmin.summary')} (${tab.toUpperCase()})`}>
            <textarea
              className="input min-h-[140px]"
              maxLength={2000}
              value={tr[tab].summary}
              onChange={(e) => setTr({ ...tr, [tab]: { ...tr[tab], summary: e.target.value } })}
            />
          </Field>
        </div>

        <div className="space-y-6">
          <div className="card space-y-4 p-6">
            <Field label={t('topicAdmin.category')}>
              <select
                className="input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">{t('topicAdmin.selectCategory')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {catLabel(c)}
                  </option>
                ))}
              </select>
            </Field>
            {categories.length === 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-300">{t('topicAdmin.noCategoriesHint')}</p>
            )}
          </div>
          <div className="card p-6">
            <div className="label">{t('topicAdmin.visibility')}</div>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600"
                checked={isPublished}
                onChange={(e) => setPublished(e.target.checked)}
              />
              <span>
                <b>{t('topicAdmin.published')}</b>
                <br />
                <span className="text-slate-500">{t('topicAdmin.publishedDesc')}</span>
              </span>
            </label>
          </div>
          <div className="flex gap-3">
            <button className="btn-primary flex-1" disabled={busy || categories.length === 0}>
              {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {t('common.save')}
            </button>
            <Link to="/admin/topics" className="btn-ghost">
              {t('common.cancel')}
            </Link>
          </div>
        </div>
      </form>
    </>
  );
}