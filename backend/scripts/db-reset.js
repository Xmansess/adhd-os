// DANGER: drops every table this app owns and re-applies the schema. Local-dev
// helper — refuses to run unless ALLOW_DB_RESET=true is in the env.

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

if (process.env.ALLOW_DB_RESET !== 'true') {
  console.error('Refusing to reset DB without ALLOW_DB_RESET=true');
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = resolve(here, '..', 'schema.sql');
const schema = readFileSync(schemaPath, 'utf8');

const DROP = `
  DROP TABLE IF EXISTS audit_log CASCADE;
  DROP TABLE IF EXISTS user_data CASCADE;
  DROP TABLE IF EXISTS verifications CASCADE;
  DROP TABLE IF EXISTS accounts CASCADE;
  DROP TABLE IF EXISTS sessions CASCADE;
  DROP TABLE IF EXISTS users CASCADE;
`;

try {
  console.log('[db-reset] dropping…');
  await pool.query(DROP);
  console.log('[db-reset] re-applying schema…');
  await pool.query(schema);
  console.log('[db-reset] done');
} catch (e) {
  console.error('[db-reset] failed:', e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
