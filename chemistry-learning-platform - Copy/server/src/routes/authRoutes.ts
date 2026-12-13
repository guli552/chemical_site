import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db';
import { authenticate } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';
import { clearSessionCookie, createSession } from '../services/sessionService';
import { USER_SELECT, getUserById, isTaken, logActivity, toDto } from '../services/userService';
import { HttpError, asyncHandler } from '../utils/http';
import { emailSchema, fullNameSchema, langSchema, passwordSchema, themeSchema, usernameSchema } from '../utils/validation';

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('timing-protection', 12); // keeps response time similar for unknown users

const registerSchema = z.object({
  fullName: fullNameSchema, username: usernameSchema, email: emailSchema,
  password: passwordSchema, confirmPassword: z.string(),
  language: langSchema.optional(), theme: themeSchema.optional(),
}).refine((d) => d.password === d.confirmPassword, { message: 'password_mismatch', path: ['confirmPassword'] });

// Public registration: the role is ALWAYS 'STUDENT' – the request body cannot change it.
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const d = registerSchema.parse(req.body);
  const fields: Record<string, string> = {};
  if (await isTaken('username', d.username)) fields.username = 'username_taken';
  if (await isTaken('email', d.email)) fields.email = 'email_taken';
  if (Object.keys(fields).length) throw new HttpError(409, 'validation', fields);

  const hash = await bcrypt.hash(d.password, 12);
  const id = await withTransaction(async (c) => {
    const u = await c.query(`INSERT INTO users (full_name, username, email, password_hash, role) VALUES ($1,$2,$3,$4,'STUDENT') RETURNING id`,
      [d.fullName, d.username, d.email, hash]);
    await c.query('INSERT INTO user_preferences (user_id, language, theme) VALUES ($1,$2,$3)', [u.rows[0].id, d.language ?? 'tk', d.theme ?? 'light']);
    return u.rows[0].id as number;
  });
  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [id]);
  await createSession(req, res, id, true);
  await logActivity(id, 'register');
  res.status(201).json({ user: await getUserById(id) });
}));

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'required').max(254),
  password: z.string().min(1, 'required').max(200),
  remember: z.boolean().optional(),
});

router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const d = loginSchema.parse(req.body);
  const r = await query(`${USER_SELECT} WHERE lower(u.username) = lower($1) OR lower(u.email) = lower($1) LIMIT 1`, [d.identifier]);
  const row = r.rows[0];
  const ok = await bcrypt.compare(d.password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, 'invalid_credentials');
  if (!row.is_active) throw new HttpError(403, 'account_disabled');
  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [row.id]);
  await createSession(req, res, row.id, !!d.remember);
  await logActivity(row.id, 'login');
  res.json({ user: toDto({ ...row, last_login_at: new Date() }) });
}));

router.post('/logout', asyncHandler(async (req, res) => {
  const token = req.cookies?.chem_session;
  if (token) {
    const { hashToken } = await import('../services/sessionService');
    await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
}));

router.get('/me', authenticate, (req, res) => { res.json({ user: req.user }); });

export default router;
