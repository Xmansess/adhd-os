// ADHD OS backend entry. Single Hono app, single port. Routes:
//   /auth/*           BetterAuth handler (sign-up, sign-in, password reset, sessions)
//   /api/me           current user
//   /api/me/export    full data dump (GDPR)
//   /api/me/delete    account + data wipe (GDPR)
//   /api/data         per-user key manifest
//   /api/data/:key    per-user value (GET/PUT/DELETE)
//   /health           liveness check for deployments
//
// CORS allows the frontend origin(s) listed in TRUSTED_ORIGINS env. Credentials
// included so the BetterAuth session cookie rides along.

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { auth } from './auth.js';
import { requireUser } from './middleware.js';
import { dataRoutes } from './routes/data.js';

const app = new Hono();

const trustedOrigins = (process.env.TRUSTED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  '*',
  cors({
    origin: trustedOrigins,
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);

// Public: which social login providers are actually configured. The sign-in
// screen reads this to decide whether to show e.g. the Google button, so a
// provider with no credentials never shows a dead button. Registered BEFORE
// the BetterAuth /auth/* catch-all so it isn't swallowed by it. Lives under
// /auth/ so the existing nginx proxy rule covers it.
app.get('/auth/social-providers', (c) =>
  c.json({
    google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  }),
);

// BetterAuth mounts its own routes under /auth/*.
app.on(['POST', 'GET'], '/auth/*', (c) => auth.handler(c.req.raw));

// Liveness check for Fly.io / Render / Kubernetes / cf health.
app.get('/health', (c) => c.json({ ok: true, ts: Date.now() }));

// Reject oversized payloads BEFORE parsing — protects against memory DoS.
// 5 MB covers the per-key inline-attachment cap (4 MB) with a small buffer.
app.use(
  '/api/*',
  bodyLimit({
    maxSize: 5 * 1024 * 1024,
    onError: (c) => c.json({ error: 'payload_too_large', max: 5 * 1024 * 1024 }, 413),
  }),
);

// Everything under /api/* requires a valid session.
app.use('/api/*', requireUser);
app.route('/api', dataRoutes);

// Catch-all 404 for unknown routes (keeps responses JSON).
app.notFound((c) => c.json({ error: 'not_found', path: c.req.path }, 404));

// Global error handler — logs the stack server-side, returns a safe message.
app.onError((err, c) => {
  console.error('[unhandled]', err);
  return c.json({ error: 'server_error' }, 500);
});

const port = Number(process.env.PORT) || 8787;
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`[adhd-os-backend] listening on http://localhost:${info.port}`);
  console.log(`[adhd-os-backend] trusted origins: ${trustedOrigins.join(', ')}`);
});
