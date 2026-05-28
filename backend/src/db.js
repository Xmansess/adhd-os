// Postgres connection pool. One pool per process; reused across requests.
// DATABASE_URL is the standard Postgres connection string:
//   postgres://user:pass@host:5432/dbname
// Works with Neon, RDS, Supabase, a $5 VPS, or local docker-compose — same shape.

import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. See backend/.env.example.');
}

// SSL is required by most managed Postgres (Neon, RDS). Local docker-compose
// doesn't use SSL — fall back to no-SSL when the URL is localhost.
const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on('error', (err) => {
  // Don't crash the process on idle-client errors; log and continue.
  console.error('[db] idle client error:', err.message);
});

/** Convenience for one-shot queries. Returns rows directly. */
export async function query(text, params) {
  const res = await pool.query(text, params);
  return res.rows;
}

/** Run fn inside a transaction. Commits on success, rolls back on throw. */
export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
