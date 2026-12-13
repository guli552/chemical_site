import { Client } from 'pg';
import { env } from '../config/env';

// Creates the database if it does not exist yet (safe to run many times).
async function main() {
  const name = env.db.database;
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error('DB_NAME may only contain letters, digits and underscore');
  const client = new Client({ ...env.db, database: 'postgres' });
  await client.connect();
  const r = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  if (r.rowCount === 0) {
    await client.query(`CREATE DATABASE "${name}"`);
    console.log(`Database "${name}" created.`);
  } else {
    console.log(`Database "${name}" already exists.`);
  }
  await client.end();
}
main().catch((e) => { console.error('Could not create database:', e.message); process.exit(1); });
