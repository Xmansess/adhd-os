# ADHD OS backend

Hono + Postgres + BetterAuth. Single Node process. Runs anywhere — local docker, Fly.io, Render, or a $5/mo VPS.

## Quick start (local dev)

```bash
cd backend
cp .env.example .env
# (edit .env — at least set BETTER_AUTH_SECRET to a random hex string)

# Start Postgres in Docker:
docker compose up -d

# Install deps + initialize schema + run:
npm install
npm run db:init
npm run dev
```

API is live at `http://localhost:8787`. Liveness check: `curl http://localhost:8787/health`.

## Endpoints

- `POST /auth/sign-up/email` — email + password sign-up (BetterAuth)
- `POST /auth/sign-in/email` — sign-in
- `POST /auth/sign-out` — sign-out (clears session cookie)
- `POST /auth/forget-password` — start password reset (sends email)
- `POST /auth/reset-password` — complete password reset
- `GET /api/me` — current user
- `POST /api/me/export` — full JSON export of this user's data (GDPR)
- `POST /api/me/delete` — wipe account + data (GDPR)
- `GET /api/data` — manifest: which keys exist + when each was last updated
- `GET /api/data/:key` — value for one key
- `PUT /api/data/:key` — body `{ "value": <any-json> }` to upsert
- `DELETE /api/data/:key` — clear

All `/api/*` routes require a valid session cookie (set by BetterAuth on sign-in). CORS allows the origins in `TRUSTED_ORIGINS`.

## Deploying

### Database
- Local: `docker compose up -d` (Postgres 16 in a container, data in `pgdata` volume).
- Production (cheap): [Neon](https://neon.tech) free tier — serverless Postgres, ~5 GB free. Copy the connection string into `DATABASE_URL`.
- Production (VPS): self-host Postgres alongside the backend on the same box. `pg_dump`/`pg_restore` moves data between any of these.

### Backend
- Local: `npm run dev` (hot reload via `node --watch`).
- Fly.io: `flyctl launch` — auto-detects Node, sets up TLS. Free tier covers small scale.
- Render: connect this repo's `backend/` folder, set the start command to `npm start`.
- VPS: `npm start` behind a reverse proxy (Caddy / Nginx) with TLS. Use `pm2` or systemd to keep it running. Single container moves between hosts with zero rewrites.

### Environment variables (production)

| Var | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (with `?sslmode=require` for Neon). |
| `BETTER_AUTH_SECRET` | Long random hex. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `BACKEND_URL` | This API's public URL (used in email links). |
| `TRUSTED_ORIGINS` | Comma-separated frontend origins allowed to call the API. |
| `RESEND_API_KEY` | [resend.com](https://resend.com) API key for transactional email. |
| `MAIL_FROM` | "Your App \<addr@yourdomain\>" — must match a verified Resend domain. |
| `PORT` | API port (default 8787). |

## Schema notes

`user_data` is intentionally a generic key-value table mirroring the frontend's `KEYS` map (`src/lib/storage.js`). Every entity type (tasks, habits, books, goals, projects, notes, money, etc.) is one row per user with the same JSON shape it has in localStorage. The frontend's existing sync engine pattern (per-key debounce, per-key pull) drops in unchanged.

Migration to per-entity relational tables is a future scope item — useful when AI-assist features need to aggregate across users (e.g., calibration baselines) or run cross-key queries. Not needed for the MVP cloud-sync shape.

## Google sign-in (optional)

Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` and the "Continue with Google" button automatically appears in the sign-in screen. Account linking is enabled, so if a user previously signed up with email/password using the same Google address, the accounts merge into one (no duplicate user).

### One-time setup at Google

1. https://console.cloud.google.com → pick / create a project.
2. **APIs & Services → OAuth consent screen** → set User Type to **External**, fill in the basics (app name, support email). For dev you can leave it in "Testing" mode and add your own email under **Test users**.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Authorized JavaScript origins: your frontend origin (e.g. `http://localhost:5173` for dev, `https://adhd-os.pages.dev` for production).
   - Authorized redirect URIs: `<BACKEND_URL>/auth/callback/google` — e.g. `http://localhost:8787/auth/callback/google` for dev, `https://api.your-domain.com/auth/callback/google` for production.
4. Copy the **Client ID** and **Client Secret** into your `.env`.
5. Restart the backend.

To add more providers (GitHub, Apple, Microsoft, etc.) extend `socialProviders` in `src/auth.js` the same way — BetterAuth has built-in support for all of them.

## What's deliberately not here yet

- More OAuth providers (GitHub / Apple / Microsoft) — same shape as Google, just a few more lines in `auth.js`.
- Rate limiting — add Hono's `rateLimiter` middleware before going public.
- Email verification gate — flip `requireEmailVerification: true` in `auth.js` once email sending is live.
- Admin dashboard — not needed until support volume justifies it.
- Per-entity tables — generic `user_data` ships the MVP; refactor when AI-assist needs it.
