import crypto from 'crypto';
import { Request, Response } from 'express';
import { query } from '../config/db';
import { env } from '../config/env';

export const COOKIE_NAME = 'chem_session';
export const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

const cookieBase = { httpOnly: true, sameSite: 'lax' as const, secure: env.cookieSecure, path: '/' };

// The raw token only lives in the HTTP-only cookie; the database stores just its SHA-256 hash.
export async function createSession(req: Request, res: Response, userId: number, remember: boolean) {
  const token = crypto.randomBytes(32).toString('hex');
  const days = remember ? env.sessionDays : 1;
  const expires = new Date(Date.now() + days * 86400000);
  await query('DELETE FROM sessions WHERE expires_at < NOW()');
  await query('INSERT INTO sessions (user_id, token_hash, user_agent, expires_at) VALUES ($1,$2,$3,$4)',
    [userId, hashToken(token), (req.headers['user-agent'] || '').slice(0, 300), expires]);
  res.cookie(COOKIE_NAME, token, remember ? { ...cookieBase, maxAge: days * 86400000 } : cookieBase);
}

export const clearSessionCookie = (res: Response) => res.clearCookie(COOKIE_NAME, cookieBase);
