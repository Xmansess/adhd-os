// /api/data/* — per-user key-value endpoints. Mirrors the frontend's KEYS shape
// from src/lib/storage.js. Every entity store (tasks, habits, books, goals,
// projects, notes, money, top3, time-blocks, ...) is one key. The frontend
// reads/writes whole JSON blobs per key, same pattern as the GitHub sync.
//
// Allowlist guards against arbitrary key writes — only the known keys are
// accepted. If a new key is added on the frontend, add it here too.

import { Hono } from 'hono';
import { pool } from '../db.js';
import { audit } from '../middleware.js';

// Mirrors KEYS from src/lib/storage.js. Keep in sync.
const ALLOWED_KEYS = new Set([
  'adhd-os:tasks',
  'adhd-os:habits',
  'adhd-os:notes',
  'adhd-os:focus',
  'adhd-os:transactions',
  'adhd-os:recurring',
  'adhd-os:wishlist',
  'adhd-os:categories',
  'adhd-os:money-settings',
  'adhd-os:projects',
  'adhd-os:books',
  'adhd-os:goals',
  'adhd-os:top3',
  'adhd-os:time-blocks',
  'adhd-os:book-progress',
  'adhd-os:goal-progress',
  'adhd-os:playlists',
  'adhd-os:day-plans',
  'adhd-os:trainer-profile',
  'adhd-os:trainer-state',
  'adhd-os:workouts',
  'adhd-os:trainer-demos',
  'adhd-os:trash',
]);

// Per-key size cap so a single payload can't blow up a row. 1 MB is generous;
// inline attachments are capped at 1 MB in frontend, total inline 4 MB.
const MAX_BYTES = 4 * 1024 * 1024;

export const dataRoutes = new Hono();

/** GET /api/data — list all keys + their updated_at for this user (manifest). */
dataRoutes.get('/data', async (c) => {
  const user = c.get('user');
  const rows = await pool.query(
    `SELECT data_key, updated_at FROM user_data WHERE user_id = $1`,
    [user.id],
  );
  const manifest = {};
  for (const r of rows.rows) {
    manifest[r.data_key] = { updatedAt: r.updated_at.getTime() };
  }
  return c.json({ manifest });
});

/** GET /api/data/:key — one key's JSON value (or 404). */
dataRoutes.get('/data/:key', async (c) => {
  const user = c.get('user');
  const key = c.req.param('key');
  if (!ALLOWED_KEYS.has(key)) return c.json({ error: 'unknown_key' }, 400);
  const rows = await pool.query(
    `SELECT data_value, updated_at FROM user_data WHERE user_id = $1 AND data_key = $2`,
    [user.id, key],
  );
  if (rows.rows.length === 0) return c.json({ error: 'not_found' }, 404);
  return c.json({
    value: rows.rows[0].data_value,
    updatedAt: rows.rows[0].updated_at.getTime(),
  });
});

/** PUT /api/data/:key — upsert this user's value for that key. */
dataRoutes.put('/data/:key', async (c) => {
  const user = c.get('user');
  const key = c.req.param('key');
  if (!ALLOWED_KEYS.has(key)) return c.json({ error: 'unknown_key' }, 400);
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'invalid_json' }, 400);
  }
  if (!('value' in body)) return c.json({ error: 'missing_value' }, 400);
  const serialized = JSON.stringify(body.value);
  if (serialized.length > MAX_BYTES) {
    return c.json({ error: 'payload_too_large', max: MAX_BYTES }, 413);
  }
  const rows = await pool.query(
    `INSERT INTO user_data (user_id, data_key, data_value, updated_at)
     VALUES ($1, $2, $3::jsonb, NOW())
     ON CONFLICT (user_id, data_key)
     DO UPDATE SET data_value = EXCLUDED.data_value, updated_at = NOW()
     RETURNING updated_at`,
    [user.id, key, serialized],
  );
  return c.json({ ok: true, updatedAt: rows.rows[0].updated_at.getTime() });
});

/** DELETE /api/data/:key — clear this user's value for that key. */
dataRoutes.delete('/data/:key', async (c) => {
  const user = c.get('user');
  const key = c.req.param('key');
  if (!ALLOWED_KEYS.has(key)) return c.json({ error: 'unknown_key' }, 400);
  await pool.query(`DELETE FROM user_data WHERE user_id = $1 AND data_key = $2`, [user.id, key]);
  return c.json({ ok: true });
});

/** GET /api/me — current user info for the frontend's session check. */
dataRoutes.get('/me', async (c) => {
  const user = c.get('user');
  return c.json({
    id: user.id,
    email: user.email,
    name: user.name || null,
    emailVerified: user.emailVerified || false,
  });
});

/** POST /api/me/export — bulk-export all user data. GDPR-friendly. */
dataRoutes.post('/me/export', async (c) => {
  const user = c.get('user');
  const rows = await pool.query(
    `SELECT data_key, data_value, updated_at FROM user_data WHERE user_id = $1`,
    [user.id],
  );
  const dump = {};
  for (const r of rows.rows) {
    dump[r.data_key] = r.data_value;
  }
  await audit(c, 'data_export', { keys: Object.keys(dump).length });
  return c.json({
    exportedAt: new Date().toISOString(),
    userId: user.id,
    email: user.email,
    data: dump,
  });
});

/** POST /api/me/delete — wipe this user's account + data. GDPR-required. */
dataRoutes.post('/me/delete', async (c) => {
  const user = c.get('user');
  await audit(c, 'account_delete_request', { email: user.email });
  // CASCADE on sessions/accounts/user_data is set in the schema.
  // BetterAuth's table is "user" (singular, quoted to preserve case).
  await pool.query(`DELETE FROM "user" WHERE "id" = $1`, [user.id]);
  return c.json({ ok: true });
});
