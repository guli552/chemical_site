import { Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CategoryCard } from '../components/CategoryCard';
import { EmptyState, PageHeader, PageLoader } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { api } from '../services/api';
import { Category } from '../types';

export default function CategoriesPage() {
  const { t } = useTranslation();
  const { data, loading } = useAsync(() => api.get<{ categories: Category[] }>('/categories'), []);
  if (loading || !data) return <PageLoader />;
  return (
    <>
      <PageHeader title={t('categories.title')} subtitle={t('categories.subtitle')} />
      {data.categories.length === 0
        ? <div className="card"><EmptyState icon={Layers} title={t('categories.empty')} text={t('categories.emptyText')} /></div>
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{data.categories.map((c) => <CategoryCard key={c.id} c={c} />)}</div>}
    </>
  );
}
