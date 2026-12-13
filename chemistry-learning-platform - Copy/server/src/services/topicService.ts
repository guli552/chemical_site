import { PoolClient } from 'pg';
import crypto from 'crypto';
import { query } from '../config/db';

export const LANGS = ['tk', 'ru', 'en'] as const;

export interface TopicTr {
  title: string;
  summary: string;
}

export interface TopicDto {
  id: number;
  categoryId: number;
  slug: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  translations: Partial<Record<(typeof LANGS)[number], TopicTr>>;
  categoryName?: string;
  categoryTranslations?: Partial<Record<(typeof LANGS)[number], { name: string }>>;
  contentCounts?: {
    explanations: number;
    materials: number;
    tasks: number;
    quizzes: number;
  };
}

const mapRow = (r: any): TopicDto => ({
  id: r.id,
  categoryId: r.category_id,
  slug: r.slug,
  sortOrder: r.sort_order,
  isPublished: r.is_published,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  translations: r.translations || {},
  categoryName: r.category_name ?? undefined,
  categoryTranslations: r.category_translations || undefined,
  contentCounts: r.content_counts
    ? {
        explanations: Number(r.content_counts.explanations || 0),
        materials: Number(r.content_counts.materials || 0),
        tasks: Number(r.content_counts.tasks || 0),
        quizzes: Number(r.content_counts.quizzes || 0),
      }
    : undefined,
});

export async function listTopics(opts: {
  includeHidden: boolean;
  categoryId?: number;
  id?: number;
  search?: string;
}) {
  const search = (opts.search || '').trim().slice(0, 100);
  const like = search ? `%${search.replace(/[\\%_]/g, '\\$&')}%` : '';

  const r = await query(
    `SELECT t.id, t.category_id, t.slug, t.sort_order, t.is_published, t.created_at, t.updated_at,
            COALESCE(
              json_object_agg(tt.lang, json_build_object('title', tt.title, 'summary', tt.summary))
              FILTER (WHERE tt.lang IS NOT NULL), '{}'::json
            ) AS translations,
            (
              SELECT COALESCE(
                json_object_agg(ct.lang, json_build_object('name', ct.name))
                FILTER (WHERE ct.lang IS NOT NULL), '{}'::json
              )
              FROM category_translations ct WHERE ct.category_id = t.category_id
            ) AS category_translations,
            (
              SELECT ct2.name FROM category_translations ct2
              WHERE ct2.category_id = t.category_id
              ORDER BY CASE ct2.lang WHEN 'en' THEN 0 WHEN 'tk' THEN 1 ELSE 2 END
              LIMIT 1
            ) AS category_name,
            json_build_object(
              'explanations', (SELECT COUNT(*) FROM explanations e WHERE e.topic_id = t.id),
              'materials', (SELECT COUNT(*) FROM educational_materials m WHERE m.topic_id = t.id),
              'tasks', (SELECT COUNT(*) FROM tasks tk WHERE tk.topic_id = t.id),
              'quizzes', (SELECT COUNT(*) FROM quizzes q WHERE q.topic_id = t.id)
            ) AS content_counts
     FROM topics t
     LEFT JOIN topic_translations tt ON tt.topic_id = t.id
     WHERE ($1::boolean OR t.is_published)
       AND ($2::int IS NULL OR t.category_id = $2)
       AND ($3::int IS NULL OR t.id = $3)
       AND (
         $4 = '' OR EXISTS (
           SELECT 1 FROM topic_translations x
           WHERE x.topic_id = t.id AND (x.title ILIKE $5 OR x.summary ILIKE $5)
         )
       )
     GROUP BY t.id
     ORDER BY t.sort_order, t.id`,
    [opts.includeHidden, opts.categoryId ?? null, opts.id ?? null, search, like || null],
  );

  return r.rows.map(mapRow);
}

export async function saveTopicTranslations(
  c: PoolClient,
  topicId: number,
  tr: Record<string, { title: string; summary: string }>,
) {
  for (const lang of LANGS) {
    await c.query(
      `INSERT INTO topic_translations (topic_id, lang, title, summary)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (topic_id, lang) DO UPDATE
       SET title = EXCLUDED.title, summary = EXCLUDED.summary`,
      [topicId, lang, tr[lang].title, tr[lang].summary ?? ''],
    );
  }
}

export function makeTopicSlug(title: string) {
  const base =
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'topic';
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

export async function getTopicContentCounts(topicId: number) {
  const r = await query(
    `SELECT
       (SELECT COUNT(*) FROM explanations WHERE topic_id = $1)::int AS explanations,
       (SELECT COUNT(*) FROM educational_materials WHERE topic_id = $1)::int AS materials,
       (SELECT COUNT(*) FROM tasks WHERE topic_id = $1)::int AS tasks,
       (SELECT COUNT(*) FROM quizzes WHERE topic_id = $1)::int AS quizzes`,
    [topicId],
  );
  return r.rows[0] as {
    explanations: number;
    materials: number;
    tasks: number;
    quizzes: number;
  };
}