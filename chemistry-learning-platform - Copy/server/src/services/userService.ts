import { query } from '../config/db';

export const USER_SELECT = `
  SELECT u.id, u.full_name, u.username, u.email, u.role, u.is_active, u.created_at, u.last_login_at, u.password_hash,
         COALESCE(p.language, 'tk') AS language, COALESCE(p.theme, 'light') AS theme
  FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id`;

export interface UserDto {
  id: number; fullName: string; username: string; email: string | null; role: 'ADMIN' | 'STUDENT';
  isActive: boolean; createdAt: string; lastLoginAt: string | null; language: string; theme: string;
}

// password_hash is NEVER sent to the client.
export function toDto(r: any): UserDto {
  return {
    id: r.id, fullName: r.full_name, username: r.username, email: r.email, role: r.role,
    isActive: r.is_active, createdAt: r.created_at, lastLoginAt: r.last_login_at, language: r.language, theme: r.theme,
  };
}

export async function getUserById(id: number) {
  const r = await query(`${USER_SELECT} WHERE u.id = $1`, [id]);
  return r.rows[0] ? toDto(r.rows[0]) : null;
}

export async function logActivity(userId: number, action: string, entityType?: string, entityId?: number, metadata?: object) {
  await query('INSERT INTO activity_logs (user_id, action, entity_type, entity_id, metadata) VALUES ($1,$2,$3,$4,$5)',
    [userId, action, entityType ?? null, entityId ?? null, metadata ? JSON.stringify(metadata) : null]);
}

export async function isTaken(field: 'username' | 'email', value: string | null, exceptId = 0): Promise<boolean> {
  if (!value) return false;
  const col = field === 'username' ? 'username' : 'email'; // fixed whitelist, never user input
  const r = await query(`SELECT 1 FROM users WHERE lower(${col}) = lower($1) AND id <> $2 LIMIT 1`, [value, exceptId]);
  return (r.rowCount ?? 0) > 0;
}
