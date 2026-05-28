// One-shot DB initializer: reads schema.sql and applies it.
// Idempotent — uses `CREATE TABLE IF NOT EXISTS`. Run after `docker compose up`
// for local dev, or after provisioning Neon for production.

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(here, '..', 'schema.sql');
const sql = readFileSync(schemaPath, 'utf8');

try {
  console.log('[db-init] applying schema from', schemaPath);
  await pool.query(sql);
  console.log('[db-init] done');
} catch (e) {
  console.error('[db-init] failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
