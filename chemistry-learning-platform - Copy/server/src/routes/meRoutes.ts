import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';
import { getUserById, isTaken } from '../services/userService';
import { HttpError, asyncHandler } from '../utils/http';
import { emailSchema, fullNameSchema, langSchema, passwordSchema, themeSchema, usernameSchema } from '../utils/validation';

const router = Router();
router.use(authenticate); // every route below needs a logged-in user (student or admin)

router.get('/', (req, res) => { res.json({ user: req.user }); });

const profileSchema = z.object({ fullName: fullNameSchema, username: usernameSchema, email: emailSchema });
router.patch('/', asyncHandler(async (req, res) => {
  const d = profileSchema.parse(req.body);
  const id = req.user!.id;
  const fields: Record<string, string> = {};
  if (await isTaken('username', d.username, id)) fields.username = 'username_taken';
  if (await isTaken('email', d.email, id)) fields.email = 'email_taken';
  if (Object.keys(fields).length) throw new HttpError(409, 'validation', fields);
  await query('UPDATE users SET full_name=$1, username=$2, email=$3 WHERE id=$4', [d.fullName, d.username, d.email, id]);
  res.json({ user: await getUserById(id) });
}));

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'required'), newPassword: passwordSchema, confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, { message: 'password_mismatch', path: ['confirmPassword'] });

router.put('/password', asyncHandler(async (req, res) => {
  const d = passwordChangeSchema.parse(req.body);
  const r = await query('SELECT password_hash FROM users WHERE id=$1', [req.user!.id]);
  if (!(await bcrypt.compare(d.currentPassword, r.rows[0].password_hash))) {
    throw new HttpError(400, 'validation', { currentPassword: 'wrong_password' });
  }
  await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(d.newPassword, 12), req.user!.id]);
  await query('DELETE FROM sessions WHERE user_id=$1 AND token_hash <> $2', [req.user!.id, req.sessionHash]); // sign out other devices
  res.json({ ok: true });
}));

const prefSchema = z.object({ language: langSchema.optional(), theme: themeSchema.optional() });
router.put('/preferences', asyncHandler(async (req, res) => {
  const d = prefSchema.parse(req.body);
  await query(
    `INSERT INTO user_preferences (user_id, language, theme) VALUES ($1, COALESCE($2,'tk'), COALESCE($3,'light'))
     ON CONFLICT (user_id) DO UPDATE SET language = COALESCE($2, user_preferences.language), theme = COALESCE($3, user_preferences.theme)`,
    [req.user!.id, d.language ?? null, d.theme ?? null]);
  res.json({ user: await getUserById(req.user!.id) });
}));

// Student learning progress (empty until educational content exists)
router.get('/progress', asyncHandler(async (req, res) => {
  const id = req.user!.id;
  const s = await query(
    `SELECT COUNT(*) FILTER (WHERE status='IN_PROGRESS')::int AS in_progress,
            COUNT(*) FILTER (WHERE status='COMPLETED')::int AS completed, COUNT(*)::int AS started
     FROM student_progress WHERE user_id=$1`, [id]);
  const cats = await query('SELECT COUNT(*)::int AS n FROM categories WHERE is_published');
  const days = await query(`SELECT COUNT(DISTINCT created_at::date)::int AS n FROM activity_logs WHERE user_id=$1`, [id]);
  const items = await query(
    `SELECT sp.topic_id, sp.status, sp.progress_percent, sp.last_accessed_at,
            (SELECT json_object_agg(tt.lang, tt.title) FROM topic_translations tt WHERE tt.topic_id = sp.topic_id) AS titles
     FROM student_progress sp WHERE sp.user_id=$1 ORDER BY sp.last_accessed_at DESC LIMIT 50`, [id]);
  res.json({
    stats: { categories: cats.rows[0].n, started: s.rows[0].started, inProgress: s.rows[0].in_progress,
             completed: s.rows[0].completed, activeDays: days.rows[0].n },
    items: items.rows.map((r) => ({ topicId: r.topic_id, status: r.status, percent: r.progress_percent, lastAccessedAt: r.last_accessed_at, titles: r.titles || {} })),
  });
}));

export default router;
