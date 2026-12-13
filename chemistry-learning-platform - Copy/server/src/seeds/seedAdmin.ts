import bcrypt from 'bcryptjs';
import { pool, query } from '../config/db';
import { env } from '../config/env';

// Creates the initial administrator ONCE. Running it again never duplicates or overwrites the account.
export async function seedAdmin() {
  const { username, password, fullName } = env.admin;
  const existing = await query('SELECT id FROM users WHERE lower(username) = lower($1)', [username]);
  if (existing.rowCount) {
    console.log(`Admin "${username}" already exists – nothing to do.`);
    return;
  }
  const hash = await bcrypt.hash(password, 12); // the password is never stored as plain text
  const r = await query(
    `INSERT INTO users (full_name, username, password_hash, role) VALUES ($1,$2,$3,'ADMIN')
     ON CONFLICT ((lower(username))) DO NOTHING RETURNING id`, [fullName, username, hash]);
  if (r.rowCount) {
    await query(`INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [r.rows[0].id]);
    console.log(`Admin "${username}" created.`);
  }
}

if (require.main === module) {
  seedAdmin().then(() => pool.end()).catch((e) => { console.error('Seeding failed:', e.message); process.exit(1); });
}
