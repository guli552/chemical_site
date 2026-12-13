import { Pool, PoolClient, QueryResult } from 'pg';
import { env } from './env';

// One shared connection pool for the whole application.
export const pool = new Pool({ ...env.db, max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 });

pool.on('error', (err) => console.error('Unexpected PostgreSQL pool error', err));

// Always use parameters ($1, $2 ...) – this is what protects us from SQL injection.
export const query = (text: string, params: unknown[] = []): Promise<QueryResult<any>> => pool.query(text, params);

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
