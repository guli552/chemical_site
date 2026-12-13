import { PoolClient } from 'pg';
import crypto from 'crypto';
import { query } from '../config/db';

export const LANGS = ['tk', 'ru', 'en'] as const;

const mapRow = (r: any) => ({
  id: r.id, slug: r.slug, imageUrl: r.image_url, sortOrder: r.sort_order, isPublished: r.is_published,
  topicCount: r.topic_count, createdAt: r.created_at, translations: r.translations || {},
});

export async function listCategories(opts: { includeHidden: boolean; id?: number }) {
  const r = await query(
    `SELECT c.id, c.slug, c.image_url, c.sort_order, c.is_published, c.created_at,
            COALESCE(json_object_agg(t.lang, json_build_object('name', t.name, 'description', t.description))
                     FILTER (WHERE t.lang IS NOT NULL), '{}'::json) AS translations,
            (SELECT COUNT(*) FROM topics tp WHERE tp.category_id = c.id AND tp.is_published)::int AS topic_count
     FROM categories c LEFT JOIN category_translations t ON t.category_id = c.id
     WHERE ($1::boolean OR c.is_published) AND ($2::int IS NULL OR c.id = $2)
     GROUP BY c.id ORDER BY c.sort_order, c.id`,
    [opts.includeHidden, opts.id ?? null]);
  return r.rows.map(mapRow);
}

export async function saveTranslations(c: PoolClient, id: number, tr: Record<string, { name: string; description: string }>) {
  for (const lang of LANGS) {
    await c.query(
      `INSERT INTO category_translations (category_id, lang, name, description) VALUES ($1,$2,$3,$4)
       ON CONFLICT (category_id, lang) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
      [id, lang, tr[lang].name, tr[lang].description]);
  }
}

export function makeSlug(name: string) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'category';
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}
