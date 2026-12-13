import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Category } from '../types';
import { localize } from '../utils/helpers';

export function CategoryImage({ c, className = 'h-12 w-12' }: { c: Category; className?: string }) {
  const name = localize(c, useTranslation().i18n.language).name;
  return c.imageUrl
    ? <img src={c.imageUrl} alt={name} className={`${className} rounded-xl object-cover`} />
    : <div className={`${className} flex items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 text-white`}><FlaskConical className="h-1/2 w-1/2" /></div>;
}

export function CategoryCard({ c }: { c: Category }) {
  const { t, i18n } = useTranslation();
  const tr = localize(c, i18n.language);
  return (
    <Link to={`/categories/${c.id}`} className="card card-hover group block p-5">
      <CategoryImage c={c} className="h-14 w-14" />
      <h3 className="mt-4 text-base font-semibold group-hover:text-violet-600 dark:group-hover:text-cyan-300">{tr.name}</h3>
      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">{tr.description}</p>
      <div className="mt-3 text-xs font-medium text-slate-400">{t('categories.topicCount', { count: c.topicCount })}</div>
    </Link>
  );
}
