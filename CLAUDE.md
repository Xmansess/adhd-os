# ADHD OS — Claude session brief

Read this first when starting a new chat or coming back after a break. It captures
everything a Claude session needs to be productive on this repo without rebuilding
context.

## What this is

Local-first PWA for ADHD brains: tasks, habits, time blocks, books, calisthenics
trainer, money, notes. Plus an optional cloud-account mode for cross-device sync
with email/password (and Google OAuth).

## Stack

- **Frontend:** React 19 + Vite + Tailwind v3. Pocket Notebook aesthetic (cream
  paper, oxblood ink, Cormorant Garamond display). PWA with service-worker
  auto-update.
- **Backend:** Hono on Node 20 + BetterAuth + Postgres 16. In `/backend`.
- **Storage modes** (mutually exclusive, user picks in Settings):
  - `local-only` — localStorage cache only, no sync.
  - `github` — mirrors to user's own private GitHub repo (existing `syncEngine.js`).
  - `cloud` — sign in to ADHD OS backend; data lives in our Postgres (`cloudSync.js`).
  - Deployed builds default to `cloud` when `VITE_CLOUD_API_URL` is set.

## Production

- URL: https://92.5.34.185.nip.io/
- Server: Oracle Cloud Ubuntu VM, IP `92.5.34.185`, user `ubuntu`
- SSH alias from owner's laptop: `ssh adhd-os` (`~/.ssh/config` + key at
  `~/.ssh/oracle_adhd`)
- Backend process: pm2, name `adhd-os-backend`, listening on `127.0.0.1:8787`
- Nginx reverse-proxies `/api/*`, `/auth/*`, `/health` to backend; serves frontend
  `~/adhd-os/dist/` at `/`.
- TLS: Let's Encrypt for `92.5.34.185.nip.io` via certbot (auto-renews).
- Server credentials snapshot: `~/adhd-os-credentials.txt` on the VM
  (`PUBLIC_IP`, `DB_PASS`, `AUTH_SECRET`).

## Deploy pipeline

Automatic on every push to `master`:

```
edit locally  →  git push origin master
              ↓
       GitHub Actions (.github/workflows/deploy.yml)
              ↓
       SSH to VM as ubuntu (via DEPLOY_SSH_KEY secret)
              ↓
   git pull → npm install → npm run build (frontend)
   → cd backend → npm install → pm2 restart → nginx reload
              ↓
       smoke-test /health, fail the action if unhealthy
```

~30 seconds end-to-end. Watch at https://github.com/Xmansess/adhd-os/actions.

Required GitHub repo secrets (Settings → Secrets and variables → Actions):
- `DEPLOY_SSH_KEY` — private key for ubuntu@92.5.34.185 (public half is in the
  VM's `~/.ssh/authorized_keys`)
- `DEPLOY_HOST` — `92.5.34.185`
- `DEPLOY_USER` — `ubuntu`

## Local development

```bash
# Frontend (hot-reload)
npm install
npm run dev               # http://localhost:5173

# Backend (--watch auto-restart)
cd backend
npm install
docker compose up -d      # local Postgres on :5432, OR set DATABASE_URL to a Neon URL
npm run db:init           # one-time, applies schema.sql
npm run dev               # http://localhost:8787
```

In the local app: Settings → Storage mode → Cloud account → Backend URL
`http://localhost:8787` → sign up against the LOCAL Postgres. Iterate fast, push
when ready.

## Day-to-day server operations

| Task | Command |
|---|---|
| View backend logs (live) | `ssh adhd-os "pm2 logs adhd-os-backend"` |
| Tail last 50 lines | `ssh adhd-os "pm2 logs adhd-os-backend --lines 50 --nostream"` |
| Restart backend | `ssh adhd-os "pm2 restart adhd-os-backend"` |
| Reload nginx (after config edit) | `ssh adhd-os "sudo systemctl reload nginx"` |
| List users in DB | `ssh adhd-os 'source <(sed s/^/export\ /g ~/adhd-os-credentials.txt) && PGPASSWORD=$DB_PASS psql -U adhd -h localhost -d adhd_os -c "SELECT id, email, \"createdAt\" FROM \"user\""'` |
| Postgres backup | `ssh adhd-os 'PGPASSWORD=$DB_PASS pg_dump -U adhd -h localhost adhd_os' > backup-$(date +%Y%m%d).sql` |
| Manual deploy (bypassing Actions) | `ssh adhd-os "cd ~/adhd-os && git pull && npm install && npm run build && cd backend && npm install && pm2 restart adhd-os-backend && sudo systemctl reload nginx"` |

## BetterAuth schema gotcha (FIXED, documented)

BetterAuth in v1.x expects table names in **singular** and column names in
**camelCase** (must be double-quoted in Postgres). The canonical schema is in
`backend/schema.sql`. Don't rename to plural / snake_case — BetterAuth's queries
hard-reference `"user"`, `"session"`, `"account"`, `"verification"` with
`"emailVerified"`, `"createdAt"`, etc.

## Conventions / voice

- Pocket Notebook palette in `tailwind.config.js` + `src/index.css`.
- Cormorant Garamond display, Source Serif Pro body, JetBrains Mono numerics.
- ADHD-friendly: no red on missed days, no streak-zeroing, quiet signals, no shame.
- Avoid em dashes in user-visible text (project voice rule).
- Stack stays portable — no Cloudflare-specific primitives (D1, Durable Objects).
  Backend can move to any Linux box; Postgres is standard; everything's a
  container away from `pg_dump`-and-go.

## gstack

This project uses [gstack](https://github.com/garrytan/gstack) for AI-assisted
workflows. Use `/browse` from gstack for all web browsing, and
`~/.claude/skills/gstack/...` for gstack file paths.

Planning: `/office-hours`, `/autoplan`, `/plan-ceo-review`, `/plan-eng-review`,
`/plan-design-review`. Build and verify: `/spec`, `/review`, `/investigate`,
`/qa`, `/cso`. Ship: `/ship`, `/land-and-deploy`, `/canary`,
`/document-release`.

**On a laptop** gstack is installed globally at `~/.claude/skills/gstack` and is
already there.

**In Claude Code on the web or the mobile app** it is not. Those sessions run in
a fresh container that clones this repo and nothing else, so a laptop home
directory never comes along. `.claude/hooks/session-start.sh` rebuilds it on
every remote session start: project dependencies first (so `/ship` and `/qa` can
run the test suite), then a shallow clone of gstack and a non-interactive
`./setup --host claude --no-team`. The hook is a no-op on a laptop.

Two limits of the phone path worth knowing:

- gstack state in `~/.gstack/` (including the ADHDOS ceo-plans) is laptop-local
  and gitignored, so remote sessions start with no memory of past plans. Commit
  anything that needs to travel.
- `/codex` (needs the OpenAI CLI plus a key), `/pair-agent` (ngrok) and gbrain
  sync (Supabase credentials) stay laptop-only. `/browse` and `/qa` work
  headless, but the headed browser and its sidebar are not visible on a phone.

Do not switch gstack to its own `--team` mode here. Team mode un-vendors gstack,
gitignores it and adds a gate that assumes every developer already installed it
globally, which would block work in an ephemeral container rather than enable
it.

## Deferred work / open questions

- `TODOS.md` at repo root — small parked items.
- `~/.gstack/projects/ADHDOS/ceo-plans/` — past CEO plans incl. the multi-user
  rollout strategy.
- AI-assist features (smart task triage, calibration insights) — Phase E in the
  CEO plan, not built yet.
- Rate limiting on `/auth/*` before any kind of public marketing.
- Email-verification gate (currently disabled in `auth.js`) to flip ON once
  Resend domain is verified.
