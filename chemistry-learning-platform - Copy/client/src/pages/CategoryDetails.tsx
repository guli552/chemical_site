import { ArrowLeft, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { CategoryImage } from '../components/CategoryCard';
import { EmptyState, PageLoader } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { api } from '../services/api';
import { Category, Topic } from '../types';
import { localize, localizeTopic } from '../utils/helpers';

export default function CategoryDetails() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { data, loading, error } = useAsync(
    () => api.get<{ category: Category; topics: Topic[] }>(`/categories/${id}`),
    [id],
  );
  if (loading) return <PageLoader />;
  if (error || !data)
    return (
      <div className="card">
        <EmptyState
          title={t('categories.notFound')}
          action={
            <Link to="/categories" className="btn-ghost">
              {t('categories.back')}
            </Link>
          }
        />
      </div>
    );
  const tr = localize(data.category, i18n.language);
  const topics = data.topics || [];
  return (
    <div className="space-y-6">
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('categories.back')}
      </Link>
      <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
        <CategoryImage c={data.category} className="h-24 w-24 shrink-0" />
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{tr.name}</h1>
          <p className="mt-2 whitespace-pre-line text-slate-600 dark:text-slate-300">
            {tr.description || '—'}
          </p>
        </div>
      </div>
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 text-lg font-semibold dark:border-white/10">
          {t('categories.topics')}
        </div>
        {topics.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={t('categories.topicsEmpty')}
            text={t('categories.topicsEmptyText')}
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/10">
            {topics.map((topic) => {
              const tt = localizeTopic(topic, i18n.language);
              return (
                <li key={topic.id}>
                  <Link
                    to={`/categories/${id}/topics/${topic.id}`}
                    className="flex items-start gap-3 px-6 py-4 transition hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-400/15 text-violet-600 dark:text-cyan-300">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white group-hover:text-violet-600">
                        {tt.title}
                      </div>
                      {tt.summary && (
                        <p className="mt-1 line-clamp-3 text-sm text-slate-500 dark:text-slate-400">
                          {tt.summary}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
