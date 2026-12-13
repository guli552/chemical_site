import { ArrowDown, ArrowUp, BookOpen, Eye, EyeOff, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState, PageHeader, PageLoader } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useErrorText } from '../../hooks/useErrorText';
import { api } from '../../services/api';
import { Category, Topic } from '../../types';
import { fmtDate, localizeCategoryName, localizeTopic } from '../../utils/helpers';

export default function TopicManagement() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const err = useErrorText();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const categoryFilter = searchParams.get('category') || 'all';

  useEffect(() => {
    const h = setTimeout(() => setQ(search), 300);
    return () => clearTimeout(h);
  }, [search]);

  const { data: catsData } = useAsync(() => api.get<{ categories: Category[] }>('/admin/categories'), []);
  const categories = catsData?.categories ?? [];

  const { data, loading, reload } = useAsync(() => {
    const params = new URLSearchParams();
    if (q) params.set('search', q);
    if (categoryFilter !== 'all') params.set('categoryId', categoryFilter);
    return api.get<{ topics: Topic[] }>(`/admin/topics?${params}`);
  }, [q, categoryFilter]);

  const list = data?.topics ?? [];

  // MUST be called every render (before any early return) – Rules of Hooks
  const byCategory = useMemo(() => {
    const map = new Map<number, Topic[]>();
    for (const topic of list) {
      const arr = map.get(topic.categoryId) || [];
      arr.push(topic);
      map.set(topic.categoryId, arr);
    }
    return map;
  }, [list]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn();
      if (ok) toast(ok);
      reload();
    } catch (e) {
      toast(err.text(e), 'error');
    }
  };

  const move = (topic: Topic, direction: -1 | 1) => {
    const group = byCategory.get(topic.categoryId) || [];
    const i = group.findIndex((x) => x.id === topic.id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= group.length) return;
    const ids = group.map((x) => x.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => api.put('/admin/topics/reorder', { ids, categoryId: topic.categoryId }));
  };

  const remove = async (topic: Topic) => {
    const counts = topic.contentCounts;
    const total = counts
      ? counts.explanations + counts.materials + counts.tasks + counts.quizzes
      : 0;
    const msg =
      total > 0
        ? t('topicAdmin.deleteConfirmContent', {
            explanations: counts?.explanations ?? 0,
            materials: counts?.materials ?? 0,
            tasks: counts?.tasks ?? 0,
            quizzes: counts?.quizzes ?? 0,
          })
        : t('topicAdmin.deleteConfirm');
    if (!window.confirm(msg)) return;
    try {
      await api.del(`/admin/topics/${topic.id}${total > 0 ? '?force=1' : ''}`);
      toast(t('common.deleted'));
      reload();
    } catch (e) {
      toast(err.text(e), 'error');
    }
  };

  const setCategory = (v: string) => {
    const next = new URLSearchParams(searchParams);
    if (v === 'all') next.delete('category');
    else next.set('category', v);
    setSearchParams(next);
  };

  if (loading && !data) return <PageLoader />;

  return (
    <>
      <PageHeader
        title={t('topicAdmin.title')}
        subtitle={t('topicAdmin.subtitle')}
        actions={
          <Link to="/admin/topics/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            {t('topicAdmin.new')}
          </Link>
        }
      />

      <div className="card mb-5 flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder={t('topicAdmin.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-full md:w-56"
          value={categoryFilter}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">{t('topicAdmin.allCategories')}</option>
          {categories.map((c) => {
            const name =
              c.translations[i18n.language as 'tk' | 'ru' | 'en']?.name ||
              c.translations.tk?.name ||
              c.translations.en?.name ||
              c.translations.ru?.name ||
              `#${c.id}`;
            return (
              <option key={c.id} value={String(c.id)}>
                {name}
              </option>
            );
          })}
        </select>
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={t('topicAdmin.empty')}
            text={t('topicAdmin.emptyText')}
            action={
              <Link to="/admin/topics/new" className="btn-primary">
                <Plus className="h-4 w-4" />
                {t('topicAdmin.new')}
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/10">
            {list.map((topic) => {
              const tr = localizeTopic(topic, i18n.language);
              const group = byCategory.get(topic.categoryId) || [];
              const idx = group.findIndex((x) => x.id === topic.id);
              const catName = localizeCategoryName(
                topic.categoryTranslations,
                i18n.language,
                topic.categoryName,
              );
              const contentTotal = topic.contentCounts
                ? topic.contentCounts.explanations +
                  topic.contentCounts.materials +
                  topic.contentCounts.tasks +
                  topic.contentCounts.quizzes
                : 0;
              return (
                <li key={topic.id} className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
                  <div className="flex flex-col">
                    <button
                      className="btn-icon h-7 w-7"
                      disabled={idx <= 0}
                      onClick={() => move(topic, -1)}
                      title={t('topicAdmin.moveUp')}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      className="btn-icon h-7 w-7"
                      disabled={idx >= group.length - 1}
                      onClick={() => move(topic, 1)}
                      title={t('topicAdmin.moveDown')}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-400/15 text-violet-600 dark:text-cyan-300">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{tr.title}</div>
                    <div className="truncate text-sm text-slate-500">
                      {catName}
                      {tr.summary ? ` · ${tr.summary}` : ''}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {t('common.date')}: {fmtDate(topic.createdAt, i18n.language)}
                      {contentTotal > 0 && (
                        <span className="ml-2">
                          · {t('topicAdmin.contentCount', { count: contentTotal })}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`badge ${
                      topic.isPublished
                        ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {topic.isPublished ? t('topicAdmin.published') : t('topicAdmin.hidden')}
                  </span>
                  <div className="flex gap-1">
                    <button
                      className="btn-icon"
                      title={topic.isPublished ? t('topicAdmin.hide') : t('topicAdmin.show')}
                      onClick={() =>
                        run(
                          () =>
                            api.patch(`/admin/topics/${topic.id}/visibility`, {
                              isPublished: !topic.isPublished,
                            }),
                          t('common.saved'),
                        )
                      }
                    >
                      {topic.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <Link
                      to={`/admin/topics/${topic.id}/content`}
                      className="btn-icon"
                      title={t('content.manage')}
                    >
                      <FileText className="h-4 w-4" />
                    </Link>
                    <Link
                      to={`/admin/topics/${topic.id}/edit`}
                      className="btn-icon"
                      title={t('common.edit')}
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      className="btn-icon hover:!text-rose-600"
                      title={t('common.delete')}
                      onClick={() => remove(topic)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
