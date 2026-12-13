import { NextFunction, Request, Response } from 'express';
import { query } from '../config/db';
import { COOKIE_NAME, hashToken } from '../services/sessionService';
import { USER_SELECT, UserDto, toDto } from '../services/userService';
import { HttpError } from '../utils/http';

declare global {
  namespace Express {
    interface Request { user?: UserDto; sessionHash?: string }
  }
}

// Authentication: who are you? (reads the HTTP-only cookie, checks the session in PostgreSQL)
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token || typeof token !== 'string') throw new HttpError(401, 'unauthenticated');
    const hash = hashToken(token);
    const r = await query(`${USER_SELECT} JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > NOW()`, [hash]);
    const row = r.rows[0];
    if (!row || !row.is_active) throw new HttpError(401, 'unauthenticated');
    req.user = toDto(row);
    req.sessionHash = hash;
    next();
  } catch (e) { next(e); }
}

// Authorization: are you allowed? Role always comes from the database, never from the client.
export const requireRole = (role: 'ADMIN' | 'STUDENT') => (req: Request, _res: Response, next: NextFunction) =>
  req.user?.role === role ? next() : next(new HttpError(403, 'forbidden'));
