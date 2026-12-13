import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import { query, withTransaction } from '../config/db';
import { authenticate, requireRole } from '../middleware/auth';
import { listCategories, makeSlug, saveTranslations } from '../services/categoryService';
import { getTopicContentCounts, listTopics, makeTopicSlug, saveTopicTranslations } from '../services/topicService';
import { isTaken } from '../services/userService';
import { HttpError, asyncHandler, intParam } from '../utils/http';
import { emailSchema, fullNameSchema, passwordSchema, usernameSchema } from '../utils/validation';

const router = Router();
// Every admin endpoint passes through these two checks, checked on the server for each request.
router.use(authenticate, requireRole('ADMIN'));

/* ---------------- Statistics & analytics (real database numbers) ---------------- */
router.get('/stats', asyncHandler(async (_req, res) => {
  const r = await query(`
    SELECT
      (SELECT COUNT(*) FROM users WHERE role='STUDENT')::int AS total_students,
      (SELECT COUNT(DISTINCT a.user_id) FROM activity_logs a JOIN users u ON u.id=a.user_id
        WHERE u.role='STUDENT' AND u.is_active AND a.created_at > NOW() - INTERVAL '7 days')::int AS active_students,
      (SELECT COUNT(*) FROM users WHERE role='STUDENT' AND NOT is_active)::int AS deactivated_students,
      (SELECT COUNT(*) FROM categories)::int AS total_categories,
      (SELECT COUNT(*) FROM categories WHERE is_published)::int AS published_categories,
      (SELECT COUNT(*) FROM student_progress WHERE status='COMPLETED')::int AS completed_activities,
      (SELECT COUNT(*) FROM users WHERE role='STUDENT' AND created_at > NOW() - INTERVAL '7 days')::int AS new_students_7d`);
  const x = r.rows[0];
  res.json({
    totalStudents: x.total_students, activeStudents: x.active_students, deactivatedStudents: x.deactivated_students,
    totalCategories: x.total_categories, publishedCategories: x.published_categories,
    completedActivities: x.completed_activities, newStudents7d: x.new_students_7d,
  });
}));

const SERIES_DAYS = `generate_series((CURRENT_DATE - ($1::int - 1))::timestamp, CURRENT_DATE::timestamp, interval '1 day')`;

router.get('/analytics', asyncHandler(async (_req, res) => {
  const reg = await query(
    `SELECT to_char(d::date,'YYYY-MM-DD') AS date, COALESCE(c.n,0)::int AS count
     FROM ${SERIES_DAYS} d
     LEFT JOIN (SELECT created_at::date AS day, COUNT(*) AS n FROM users
                WHERE role='STUDENT' AND created_at >= CURRENT_DATE - ($1::int - 1) GROUP BY 1) c ON c.day = d::date
     ORDER BY d`, [30]);
  const act = await query(
    `SELECT to_char(d::date,'YYYY-MM-DD') AS date, COALESCE(c.n,0)::int AS count
     FROM ${SERIES_DAYS} d
     LEFT JOIN (SELECT a.created_at::date AS day, COUNT(*) AS n FROM activity_logs a JOIN users u ON u.id=a.user_id
                WHERE u.role='STUDENT' AND a.created_at >= CURRENT_DATE - ($1::int - 1) GROUP BY 1) c ON c.day = d::date
     ORDER BY d`, [14]);
  const prog = await query(
    `SELECT (SELECT COUNT(*) FROM student_progress WHERE status='COMPLETED')::int AS completed,
            (SELECT COUNT(*) FROM student_progress WHERE status='IN_PROGRESS')::int AS in_progress,
            (SELECT COUNT(*) FROM users u WHERE u.role='STUDENT' AND NOT EXISTS (SELECT 1 FROM student_progress sp WHERE sp.user_id=u.id))::int AS not_started`);
  const top = await query(
    `SELECT u.id, u.full_name, u.username, COUNT(a.id)::int AS events
     FROM users u JOIN activity_logs a ON a.user_id=u.id WHERE u.role='STUDENT'
     GROUP BY u.id ORDER BY events DESC, u.full_name LIMIT 5`);
  const idle = await query(
    `SELECT u.id, u.full_name, u.username, u.created_at FROM users u
     WHERE u.role='STUDENT' AND NOT EXISTS (SELECT 1 FROM student_progress sp WHERE sp.user_id=u.id)
     ORDER BY u.created_at DESC LIMIT 20`);
  res.json({
    registrations: reg.rows, activity: act.rows,
    progress: { completed: prog.rows[0].completed, inProgress: prog.rows[0].in_progress, notStarted: prog.rows[0].not_started },
    mostActive: top.rows.map((r) => ({ id: r.id, fullName: r.full_name, username: r.username, events: r.events })),
    notStarted: idle.rows.map((r) => ({ id: r.id, fullName: r.full_name, username: r.username, createdAt: r.created_at })),
  });
}));

/* ---------------- Student management ---------------- */
router.get('/students', asyncHandler(async (req, res) => {
  const search = String(req.query.search ?? '').trim().slice(0, 100);
  const status = ['active', 'inactive', 'not_started'].includes(String(req.query.status)) ? String(req.query.status) : 'all';
  const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
  const r = await query(
    `SELECT u.id, u.full_name, u.username, u.email, u.is_active, u.created_at, u.last_login_at,
            (SELECT COUNT(*) FROM activity_logs a WHERE a.user_id=u.id)::int AS activity_count,
            (SELECT COUNT(*) FROM student_progress sp WHERE sp.user_id=u.id)::int AS started_count,
            (SELECT COUNT(*) FROM student_progress sp WHERE sp.user_id=u.id AND sp.status='COMPLETED')::int AS completed_count
     FROM users u
     WHERE u.role='STUDENT' AND ($1 = '' OR u.full_name ILIKE $2 OR u.username ILIKE $2)
       AND ($3 = 'all' OR $3 = 'not_started' OR u.is_active = ($3 = 'active'))
     ORDER BY u.created_at DESC LIMIT 500`, [search, like, status]);
  let rows = r.rows;
  if (status === 'not_started') rows = rows.filter((x) => x.started_count === 0);
  res.json({
    students: rows.map((x) => ({
      id: x.id, fullName: x.full_name, username: x.username, email: x.email, isActive: x.is_active,
      createdAt: x.created_at, lastLoginAt: x.last_login_at, activityCount: x.activity_count,
      startedCount: x.started_count, completedCount: x.completed_count,
    })),
  });
}));

async function getStudentRow(id: number) {
  const r = await query(`SELECT id, full_name, username, email, is_active, created_at, last_login_at FROM users WHERE id=$1 AND role='STUDENT'`, [id]);
  if (!r.rows[0]) throw new HttpError(404, 'not_found');
  return r.rows[0];
}

router.get('/students/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const u = await getStudentRow(id);
  const stats = await query(
    `SELECT COUNT(*)::int AS started, COUNT(*) FILTER (WHERE status='COMPLETED')::int AS completed,
            COUNT(*) FILTER (WHERE status='IN_PROGRESS')::int AS in_progress FROM student_progress WHERE user_id=$1`, [id]);
  const total = await query('SELECT COUNT(*)::int AS n FROM activity_logs WHERE user_id=$1', [id]);
  const progress = await query(
    `SELECT sp.topic_id, sp.status, sp.progress_percent, sp.last_accessed_at,
            (SELECT json_object_agg(tt.lang, tt.title) FROM topic_translations tt WHERE tt.topic_id = sp.topic_id) AS titles
     FROM student_progress sp WHERE sp.user_id=$1 ORDER BY sp.last_accessed_at DESC LIMIT 100`, [id]);
  const recent = await query('SELECT id, action, entity_type, entity_id, created_at FROM activity_logs WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30', [id]);
  const byDay = await query(
    `SELECT to_char(d::date,'YYYY-MM-DD') AS date, COALESCE(c.n,0)::int AS count
     FROM ${SERIES_DAYS} d
     LEFT JOIN (SELECT created_at::date AS day, COUNT(*) AS n FROM activity_logs WHERE user_id=$2 AND created_at >= CURRENT_DATE - ($1::int - 1) GROUP BY 1) c ON c.day = d::date
     ORDER BY d`, [14, id]);
  res.json({
    student: { id: u.id, fullName: u.full_name, username: u.username, email: u.email, isActive: u.is_active, createdAt: u.created_at, lastLoginAt: u.last_login_at },
    stats: { ...stats.rows[0], inProgress: stats.rows[0].in_progress, activityCount: total.rows[0].n },
    progress: progress.rows.map((r) => ({ topicId: r.topic_id, status: r.status, percent: r.progress_percent, lastAccessedAt: r.last_accessed_at, titles: r.titles || {} })),
    recentActivity: recent.rows.map((r) => ({ id: r.id, action: r.action, entityType: r.entity_type, entityId: r.entity_id, createdAt: r.created_at })),
    activityByDay: byDay.rows,
  });
}));

const studentUpdateSchema = z.object({
  fullName: fullNameSchema, username: usernameSchema, email: emailSchema, isActive: z.boolean(),
  newPassword: z.union([z.literal(''), passwordSchema]).optional(),
});
router.patch('/students/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  await getStudentRow(id); // also guarantees the target is a STUDENT, never an admin
  const d = studentUpdateSchema.parse(req.body);
  const fields: Record<string, string> = {};
  if (await isTaken('username', d.username, id)) fields.username = 'username_taken';
  if (await isTaken('email', d.email, id)) fields.email = 'email_taken';
  if (Object.keys(fields).length) throw new HttpError(409, 'validation', fields);
  await query('UPDATE users SET full_name=$1, username=$2, email=$3, is_active=$4 WHERE id=$5', [d.fullName, d.username, d.email, d.isActive, id]);
  if (d.newPassword) await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(d.newPassword, 12), id]);
  if (!d.isActive || d.newPassword) await query('DELETE FROM sessions WHERE user_id=$1', [id]);
  res.json({ ok: true });
}));

router.delete('/students/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  await getStudentRow(id);
  await query(`DELETE FROM users WHERE id=$1 AND role='STUDENT'`, [id]); // cascades to sessions, logs, progress
  res.json({ ok: true });
}));

/* ---------------- Category management ---------------- */
const tr = z.object({
  name: z.string().trim().min(1, 'name_required').max(120, 'name_required'),
  description: z.string().trim().max(2000, 'invalid').default(''),
});
const categorySchema = z.object({
  translations: z.object({ tk: tr, ru: tr, en: tr }),
  imageUrl: z.string().regex(/^\/uploads\/[A-Za-z0-9._-]+$/, 'invalid_image').nullable().optional(),
  isPublished: z.boolean(),
});

router.get('/categories', asyncHandler(async (_req, res) => { res.json({ categories: await listCategories({ includeHidden: true }) }); }));

router.put('/categories/reorder', asyncHandler(async (req, res) => {
  const { ids } = z.object({ ids: z.array(z.number().int().positive()).max(1000) }).parse(req.body);
  await query(`UPDATE categories c SET sort_order = v.ord FROM unnest($1::int[]) WITH ORDINALITY AS v(id, ord) WHERE c.id = v.id`, [ids]);
  res.json({ ok: true });
}));

router.get('/categories/:id', asyncHandler(async (req, res) => {
  const [cat] = await listCategories({ includeHidden: true, id: intParam(req.params.id) });
  if (!cat) throw new HttpError(404, 'not_found');
  res.json({ category: cat });
}));

router.post('/categories', asyncHandler(async (req, res) => {
  const d = categorySchema.parse(req.body);
  const id = await withTransaction(async (c) => {
    const r = await c.query(
      `INSERT INTO categories (slug, image_url, is_published, sort_order)
       VALUES ($1,$2,$3,(SELECT COALESCE(MAX(sort_order),0)+1 FROM categories)) RETURNING id`,
      [makeSlug(d.translations.en.name), d.imageUrl ?? null, d.isPublished]);
    await saveTranslations(c, r.rows[0].id, d.translations);
    return r.rows[0].id as number;
  });
  const [category] = await listCategories({ includeHidden: true, id });
  res.status(201).json({ category });
}));

router.put('/categories/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const d = categorySchema.parse(req.body);
  await withTransaction(async (c) => {
    const r = await c.query('UPDATE categories SET image_url=$1, is_published=$2 WHERE id=$3', [d.imageUrl ?? null, d.isPublished, id]);
    if (r.rowCount === 0) throw new HttpError(404, 'not_found');
    await saveTranslations(c, id, d.translations);
  });
  const [category] = await listCategories({ includeHidden: true, id });
  res.json({ category });
}));

router.patch('/categories/:id/visibility', asyncHandler(async (req, res) => {
  const { isPublished } = z.object({ isPublished: z.boolean() }).parse(req.body);
  const r = await query('UPDATE categories SET is_published=$1 WHERE id=$2', [isPublished, intParam(req.params.id)]);
  if (r.rowCount === 0) throw new HttpError(404, 'not_found');
  res.json({ ok: true });
}));

router.delete('/categories/:id', asyncHandler(async (req, res) => {
  const r = await query('DELETE FROM categories WHERE id=$1', [intParam(req.params.id)]);
  if (r.rowCount === 0) throw new HttpError(404, 'not_found');
  res.json({ ok: true });
}));


/* ---------------- Topic management ---------------- */
const topicTr = z.object({
  title: z.string().trim().min(1, 'name_required').max(200, 'name_required'),
  summary: z.string().trim().max(2000, 'invalid').default(''),
});
const topicSchema = z.object({
  categoryId: z.number().int().positive(),
  translations: z.object({ tk: topicTr, ru: topicTr, en: topicTr }),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).optional(),
});

router.get('/topics', asyncHandler(async (req, res) => {
  const categoryId = req.query.categoryId ? intParam(req.query.categoryId) : undefined;
  const search = String(req.query.search ?? '').trim().slice(0, 100);
  const topics = await listTopics({ includeHidden: true, categoryId, search: search || undefined });
  res.json({ topics });
}));

router.put('/topics/reorder', asyncHandler(async (req, res) => {
  const { ids, categoryId } = z
    .object({
      ids: z.array(z.number().int().positive()).max(1000),
      categoryId: z.number().int().positive().optional(),
    })
    .parse(req.body);
  if (categoryId) {
    await query(
      `UPDATE topics t SET sort_order = v.ord
       FROM unnest($1::int[]) WITH ORDINALITY AS v(id, ord)
       WHERE t.id = v.id AND t.category_id = $2`,
      [ids, categoryId],
    );
  } else {
    await query(
      `UPDATE topics t SET sort_order = v.ord
       FROM unnest($1::int[]) WITH ORDINALITY AS v(id, ord)
       WHERE t.id = v.id`,
      [ids],
    );
  }
  res.json({ ok: true });
}));


router.get('/topics/:id', asyncHandler(async (req, res) => {
  const [topic] = await listTopics({ includeHidden: true, id: intParam(req.params.id) });
  if (!topic) throw new HttpError(404, 'not_found');
  res.json({ topic });
}));

router.post('/topics', asyncHandler(async (req, res) => {
  const d = topicSchema.parse(req.body);
  const cat = await query('SELECT id FROM categories WHERE id = $1', [d.categoryId]);
  if (!cat.rows[0]) throw new HttpError(400, 'validation', { categoryId: 'not_found' });

  const id = await withTransaction(async (c) => {
    const sort = d.sortOrder ?? (
      await c.query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM topics WHERE category_id = $1', [d.categoryId])
    ).rows[0].n;
    const r = await c.query(
      `INSERT INTO topics (category_id, slug, sort_order, is_published)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [d.categoryId, makeTopicSlug(d.translations.en.title || d.translations.tk.title), sort, d.isPublished],
    );
    await saveTopicTranslations(c, r.rows[0].id, d.translations);
    return r.rows[0].id as number;
  });
  const [topic] = await listTopics({ includeHidden: true, id });
  res.status(201).json({ topic });
}));

router.put('/topics/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const d = topicSchema.parse(req.body);
  const cat = await query('SELECT id FROM categories WHERE id = $1', [d.categoryId]);
  if (!cat.rows[0]) throw new HttpError(400, 'validation', { categoryId: 'not_found' });

  await withTransaction(async (c) => {
    const r = await c.query(
      `UPDATE topics SET category_id = $1, is_published = $2,
         sort_order = COALESCE($3, sort_order), updated_at = NOW()
       WHERE id = $4`,
      [d.categoryId, d.isPublished, d.sortOrder ?? null, id],
    );
    if (r.rowCount === 0) throw new HttpError(404, 'not_found');
    await saveTopicTranslations(c, id, d.translations);
  });
  const [topic] = await listTopics({ includeHidden: true, id });
  res.json({ topic });
}));

router.patch('/topics/:id/visibility', asyncHandler(async (req, res) => {
  const { isPublished } = z.object({ isPublished: z.boolean() }).parse(req.body);
  const r = await query('UPDATE topics SET is_published = $1, updated_at = NOW() WHERE id = $2', [
    isPublished,
    intParam(req.params.id),
  ]);
  if (r.rowCount === 0) throw new HttpError(404, 'not_found');
  res.json({ ok: true });
}));


router.delete('/topics/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const counts = await getTopicContentCounts(id);
  const force = String(req.query.force || '') === '1';
  const total = counts.explanations + counts.materials + counts.tasks + counts.quizzes;
  if (total > 0 && !force) {
    throw new HttpError(409, 'has_content', {
      explanations: String(counts.explanations),
      materials: String(counts.materials),
      tasks: String(counts.tasks),
      quizzes: String(counts.quizzes),
    });
  }
  const r = await query('DELETE FROM topics WHERE id = $1', [id]);
  if (r.rowCount === 0) throw new HttpError(404, 'not_found');
  res.json({ ok: true, deletedContent: counts });
}));

/* ---------------- Image upload (category images) ---------------- */
export const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
const EXT: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'invalid_file') as any)),
});
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) throw new HttpError(400, 'invalid_file');
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

export default router;
