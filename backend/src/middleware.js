// Auth middleware for protected routes. Verifies the BetterAuth session,
// attaches the user to the Hono context, or 401s.
//
// Usage: app.use('/api/*', requireUser); then `c.get('user')` inside a route.

import { auth } from './auth.js';

export async function requireUser(c, next) {
  try {
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session?.user) {
      return c.json({ error: 'unauthenticated' }, 401);
    }
    c.set('user', session.user);
    c.set('session', session.session);
    await next();
  } catch (e) {
    console.error('[middleware/requireUser]', e.message);
    return c.json({ error: 'auth_error' }, 401);
  }
}

/** Append-only audit log entry. Best-effort; never throws to the caller. */
export async function audit(c, event, detail = null) {
  try {
    const { pool } = await import('./db.js');
    const user = c.get('user');
    const ip = c.req.header('x-forwarded-for') || c.req.header('cf-connecting-ip') || null;
    const ua = c.req.header('user-agent') || null;
    await pool.query(
      `INSERT INTO audit_log (user_id, event, detail, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [user?.id || null, event, detail ? JSON.stringify(detail) : null, ip, ua],
    );
  } catch (e) {
    console.error('[audit] failed to log:', e.message);
  }
}
