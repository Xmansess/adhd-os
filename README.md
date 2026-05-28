# ADHD OS

> *A notebook for your day.*

A local-first, single-page **Life OS** designed for ADHD brains. Tasks, habits, time blocks, books, education, money, notes, a Pomodoro focus timer, and a full calisthenics trainer — all on one warm cream-paper page.

No account. No backend. No telemetry. Your data lives in your browser, on your disk, or in a private GitHub repo you own.

---

## Table of contents

- [Why this exists](#why-this-exists)
- [Feature tour](#feature-tour)
- [The credits ledger](#the-credits-ledger)
- [Stack](#stack)
- [Architecture](#architecture)
- [Storage backends](#storage-backends)
- [Cloud sync (GitHub-backed)](#cloud-sync-github-backed)
- [PWA / offline](#pwa--offline)
- [Repository layout](#repository-layout)
- [Data model](#data-model)
- [Design system](#design-system)
- [Run locally](#run-locally)
- [Build & deploy](#build--deploy)
- [Known caveats](#known-caveats)
- [License](#license)

---

## Why this exists

Most productivity apps fight the ADHD brain: too many surfaces, gamification noise, login walls, opaque sync. **ADHD OS** is the opposite — a single static page that opens instantly, captures anything in a keystroke, and keeps its mouth shut about the rest. Pocket Notebook aesthetic: warm cream paper, oxblood ink, serif headlines, no chrome.

It's a daily-driver. The home tab (**Do**) is the whole point; everything else is a drawer you open when you need it.

## Feature tour

| Tab | What it does |
|---|---|
| **Do** | Quick capture, Top 3 priorities, day broken into time blocks, drag-and-drop scheduling, daily habits checklist, pinned books/sub-goals. |
| **Focus** | Pomodoro timer with mid-session task switching, session logging, calibration that learns whether you under- or over-estimate. |
| **Books** | Currently-reading / backlog / finished with drag-and-drop. Categories, attachments (PDFs via folder mode), per-day reading progress. |
| **Education** | Long-arc goals with sub-goal roadmaps. Pin sub-goals to today's plan. |
| **Habits** | Daily / weekly habits with routine sub-steps, days-of-week scheduling, streak tracking. |
| **Train** | Calisthenics trainer — profile, 14-day onboarding, 48 exercises across 8 movement patterns with L0–L7 progression ladders, animated SVG demos, session player with per-set logging, history. |
| **Projects** | Group related tasks. Per-project calibration. |
| **Money** | Transactions, recurring costs, wishlist with cool-off window, categories, monthly review, paycheck logging. |
| **Notes** | Labeled notes with attachments and linked tasks. |
| **Trash** | 7-day soft delete with restore (auto-purges hourly). |
| **Settings** | Time-block template, storage / sync configuration, credit explanation. |

A floating **MusicPlayer** widget (Audius) is mounted at the app root so audio survives tab switches.

## The credits ledger

A small running counter ticks up as you complete things — not gamified, just a signal of activity. Single source of truth lives in [`src/lib/credits.js`](src/lib/credits.js):

| Action | Credits |
|---|---|
| Complete a task | **10** each |
| Complete a workout | **15** each |
| Mark a habit done (all sub-steps if it has a routine) | **5** each |
| Log side-gig income | **8** each |
| Log regular income | **3** each |
| Log an expense | **1** each |

The badge in the header shows today's credits with a popover breakdown.

## Stack

- **Vite 8** + **React 19** + **Tailwind v3** (CSS-only, no UI lib)
- **`lucide-react`** for icons
- **`vite-plugin-pwa`** (Workbox) — installable, offline-capable
- **localStorage** as the always-on cache
- **File System Access API** for real files on disk (Chromium only)
- **GitHub Contents API** for optional cross-device cloud sync
- No backend. No database. No API keys (other than your own GitHub PAT, kept on-device).
- ~500 KB gzipped, builds in ~1 second.

## Architecture

Single-page React app. State is hoisted into [`src/App.jsx`](src/App.jsx) and threaded down as props — no Redux, no Zustand, no Context except where unavoidable. Persistence is a thin layer around `localStorage` with two optional mirrors.

```
                    ┌────────────────────────┐
                    │       App.jsx          │   ← all React state lives here
                    │  (tasks, habits, …)    │
                    └──────────┬─────────────┘
                               │  safeGet / safeSet
                               ▼
                ┌──────────────────────────────┐
                │    src/lib/storage.js        │   ← fan-out
                └──┬──────────────┬────────────┘
                   │              │
        always ────┘              └──── conditional mirrors
       ┌───────────────┐    ┌─────────────────┐    ┌────────────────┐
       │ localStorage  │    │  syncEngine.js  │    │ fileStorage.js │
       │  (the cache)  │    │   → GitHub      │    │ → on-disk JSON │
       └───────────────┘    └─────────────────┘    └────────────────┘
```

Key invariants:

- **localStorage is the canonical "saved" moment** — every other backend is a mirror.
- **Cloud sync and folder mode are mutually exclusive** (the Settings UI enforces this). Cloud is the multi-device path; folder is the single-machine "I want files I can grep" path.
- **Every deletion routes through `moveToTrash`** with the full original payload. Restore reinserts intact; purge runs hourly and on boot for anything > 7 days old.
- **`focusSessions` are append-only** time intervals on each task. The calibration math in [`src/lib/estimate.js`](src/lib/estimate.js) reads them to compute a personal under-/over-shoot ratio (median of the last 20 completed estimates).
- **Top 3** is a list of `{ kind, id }` references (`task` / `book` / `subgoal`). A `useEffect` prunes refs to deleted entities but leaves *done* refs pinned on purpose.
- **Per-day block overrides** (`dayPlans[yyyy-mm-dd].blocks`) shadow the global `timeBlocks` template. `blocksForDate` in [`src/lib/helpers.js`](src/lib/helpers.js) resolves the right set.

## Storage backends

### 1. localStorage (default)

Keys are namespaced `adhd-os:*`. The full list is exported as `KEYS` from [`src/lib/storage.js`](src/lib/storage.js). A small `META_KEY` blob tracks per-key `savedAt` timestamps, used to warn before clobbering newer local edits when reconnecting a folder.

### 2. Local folder (File System Access API)

Open *Settings → Storage → Connect a folder*. The app then mirrors every change to plain JSON files (`tasks.json`, `habits.json`, …) inside the folder. Drop the folder inside iCloud Drive / Dropbox / OneDrive and you have passive cross-device sync without ever touching a server. Directory handle is persisted to IndexedDB so the connection survives reloads (with silent `tryRestore()` on boot).

Browser support: Chromium-based (Chrome, Edge, Brave, Opera). Firefox/Safari fall back to localStorage-only.

Attachments larger than the inline cap (1 MB / file, 4 MB / entity) get stored on disk under `<folder>/attachments/<entityKey>/<entityId>/...` with just a relative path persisted in the entity JSON. See [`src/lib/attachments.js`](src/lib/attachments.js).

## Cloud sync (GitHub-backed)

[`src/lib/githubSync.js`](src/lib/githubSync.js) wraps the GitHub Contents API; [`src/lib/syncEngine.js`](src/lib/syncEngine.js) orchestrates. Setup flow lives in [`src/views/SyncSetupView.jsx`](src/views/SyncSetupView.jsx).

How it works:

- One private repo of your choice, one JSON file per storage key (`tasks.json`, `habits.json`, …).
- Auth is a **fine-grained PAT** scoped to that one repo, pasted on first-run setup, persisted only in `localStorage` (never synced into the repo itself).
- **Push:** 3-second debounce per key. A flurry of keystrokes becomes one commit.
- **Pull:** every 5 minutes while the tab is visible, plus immediate pulls on `visibilitychange → visible`, `focus`, and `online`.
- **Conflict policy:** last-write-wins. If GitHub returns a 409 (sha mismatch), the engine refetches the file, takes the new sha, and force-pushes the local value with `force update … (conflict resolved local)` as the commit message.
- **State machine:** `idle | pulling | pushing | offline | rate-limit | error | disabled`. Surfaced via [`src/components/SyncStatusDot.jsx`](src/components/SyncStatusDot.jsx).
- **Rate budget:** 5,000 auth'd requests/hour. A typical day stays well under.

## PWA / offline

[`vite.config.js`](vite.config.js) wires up `vite-plugin-pwa` (Workbox) with `registerType: 'autoUpdate'` — a fresh app installs silently on each release.

Runtime cache policy:

- App shell (HTML/JS/CSS/SVG/woff2) → **precache**.
- Google Fonts → **CacheFirst**, 1 year.
- `api.github.com` → **NetworkOnly**. Never cache user data; offline sync silently falls back to localStorage.
- `api.audius.co` → **StaleWhileRevalidate**, 1 day. Music is best-effort.

The web app manifest sets `display: standalone`, theme/background `#f6efe1`, and uses `/favicon.svg` for icons (with `purpose: maskable` for Android). iOS uses the `apple-touch-icon` link in [`index.html`](index.html).

A pre-React inline `#initial-loader` ("a notebook for your day" with a pulsing oxblood dot) renders before JS hydrates, so the page never flashes blank.

## Repository layout

```
.
├── index.html                  pre-React shell + inline loader + meta tags
├── vite.config.js              Vite + PWA config (manifest, runtime caches)
├── tailwind.config.js          Pocket Notebook palette + heavy safelist
├── postcss.config.js
├── vercel.json                 SPA rewrites + security headers
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx                React mount point
    ├── index.css               Tailwind base + custom paper/ink utilities
    ├── App.jsx                 all React state + ops; the spine of the app
    │
    ├── components/             reusable UI atoms
    │   ├── Sidebar.jsx         desktop left rail (11 tabs)
    │   ├── MobileNav.jsx       bottom nav for narrow viewports
    │   ├── Header.jsx          greeting, date, credits, current block
    │   ├── CreditsBadge.jsx    floating credit chip + breakdown popover
    │   ├── DayCalendar.jsx     drag-and-drop day grid
    │   ├── TimeBlockEditor.jsx edit time-block template / per-day overrides
    │   ├── TaskRow.jsx         one task line with checkbox/inline edit
    │   ├── TaskEditor.jsx      task detail modal
    │   ├── LabelChipsInput.jsx tag chip input (notes/books)
    │   ├── ExerciseAnimation.jsx hand-drawn SVG exercise animations
    │   ├── MusicPlayer.jsx     Audius search + playlists, floating widget
    │   └── SyncStatusDot.jsx   GitHub sync state indicator
    │
    ├── views/                  top-level tabs (one file per tab)
    │   ├── TodayView.jsx       — "Do" tab; the hub
    │   ├── FocusView.jsx       — Pomodoro
    │   ├── HabitsView.jsx
    │   ├── BooksView.jsx
    │   ├── EducationView.jsx
    │   ├── ProjectsView.jsx
    │   ├── MoneyView.jsx
    │   ├── NotesView.jsx
    │   ├── TrashView.jsx
    │   ├── SettingsView.jsx
    │   ├── SyncSetupView.jsx   first-run cloud sync wizard
    │   ├── TrainView.jsx       — Train tab entry
    │   ├── TrainOnboarding.jsx
    │   ├── TrainProfileView.jsx
    │   ├── TrainSessionView.jsx per-set logger
    │   ├── TrainHistoryView.jsx
    │   └── TrainLibraryView.jsx exercise browser
    │
    └── lib/                    pure logic (no React)
        ├── helpers.js          ids, dates, streaks, block math, money fmt
        ├── storage.js          KEYS map, safeGet/safeSet fan-out
        ├── credits.js          credit weights + computeCredits / breakdownToday
        ├── estimate.js         focus-session math, calibration ratio
        ├── attachments.js      inline vs disk attachment ingestion
        ├── labels.js           shared label/chip helpers
        ├── fileStorage.js      File System Access API wrapper + IndexedDB handle persistence
        ├── githubSync.js       GitHub Contents API client (get/put, rate-limit awareness)
        ├── syncEngine.js       state machine, debounce, periodic pull, conflict retry
        └── calisthenics/
            ├── index.js        public surface + buildSessionForToday
            ├── exercises.js    48 exercises, 8 patterns, L0–L7 ladders
            ├── routines.js     beginner-3d / intermediate-4d / etc. templates
            ├── substitutions.js equipment-aware fallbacks
            └── onboarding.js   14-day test/calibration plan
```

## Data model

All state is JSON. Each top-level entity is its own array (or object) under one `adhd-os:*` key in localStorage. Sketches below — the authoritative shapes live in `App.jsx`'s `add*` / `update*` ops.

```js
// Tasks
{ id, text, status: 'today'|'later'|'done',
  projectId, scheduledTime, fromHabitId, blockId, noteId,
  priority, dueDate, estimatedMinutes,
  focusSessions: [{ startedAt, endedAt }],
  createdAt, completedAt? }

// Habits — routine-capable
{ id, name, purpose, blockId, daysOfWeek: [0..6]|null,
  subSteps: [{ id, name }]|null,
  completions: { [yyyy-mm-dd]: true | { done, subSteps: { [stepId]: true } } } }

// Books
{ id, title, author?, totalPages?, currentPage,
  dailyGoalPages, status: 'backlog'|'reading'|'done',
  startedAt?, finishedAt?, blockId, attachments? }

// Goals (Education)
{ id, title, why, subgoals: [{ id, title, status, activeForToday, blockId }] }

// Money
transactions:  [{ id, amount, note, type: 'expense'|'income', categoryId, source, date }]
recurring:     [{ id, name, amount, dayOfMonth, kind: 'bill'|'subscription' }]
wishlist:      [{ id, name, amount, notes, addedAt }]
categories:    [{ id, name, plannedAmount, emoji }]
moneySettings: { currency, salary, salaryDay, coolOffDays }

// Notes
{ id, title, body, labels, attachments?, updatedAt }

// Trainer
trainerProfile: { level, daysPerWeek, location, equipment, sessionLengthMinutes,
                  goals, limits, routineKey, onboardingState, onboardingStartedAt }
trainerState:   { [pattern]: { level: 'L0'..'L7', sinceSessions, lastProgressedAt } }
workouts:       [{ id, routineKey, routineDay, exercises: [{ exerciseId, sets: [{ reps?, seconds?, rir? }] }],
                   status: 'in_progress'|'done', createdAt, completedAt }]

// Misc
top3:          [{ kind: 'task'|'book'|'subgoal', id }]   // hard cap of 3
timeBlocks:    [{ id, label, start: 'HH:MM', end: 'HH:MM', color }]
dayPlans:      { [yyyy-mm-dd]: { blocks: [...] } }       // per-day overrides
focus:         { status: 'idle'|'running'|'break', startedAt, endTime, totalSeconds,
                 taskId, sessionsToday, sessionDate }
playlists:     [{ id, name, tracks: [{ id, title, user, artwork }], createdAt }]
trash:         [{ id: 'tr-…', kind, payload, context?, deletedAt }]
```

## Design system

The **Pocket Notebook** palette in [`tailwind.config.js`](tailwind.config.js):

- **Paper** (`#fdfaf2` → `#c6b793`) — backgrounds
- **Ink** (`#2a1e10` → `#f2ede2`) — text
- **Oxblood** (`#7c2d12` accent only)
- Per-block accent colors (amber / orange / sky / indigo / rose / emerald / purple / stone) — heavily safelisted because Tailwind v3's JIT can't see them when they're chosen at runtime.

Typography:

- **Cormorant Garamond** italic serif for headlines
- **Source Serif Pro** for body
- **JetBrains Mono** for timestamps, numbers, kbd

A vertical oxblood-100 "margin rule" sits 12px from the left on desktop, the way a notebook does. The active sidebar item gets a 2px oxblood bar on its left edge — the loud indicator.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Build & deploy

```bash
npm run build       # → dist/
npm run preview     # serve the build locally
```

`dist/` is a static bundle that deploys anywhere. The repo includes [`vercel.json`](vercel.json) with SPA rewrites (`/(.*) → /`) and tightened headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` denying camera/mic/geolocation). Asset URLs are immutable-cached for a year.

## Known caveats

- **Folder mode is Chromium-only.** No way around this — Firefox and Safari haven't shipped the File System Access API.
- **GitHub sync uses the Contents API** (not Git Data API). Practical per-file limit is ~1 MB; well within reach for JSON state but you wouldn't put a 200 MB video here. Use disk-mode attachments for big binaries.
- **Last-write-wins on conflict.** Two devices editing the same key inside the 3-second debounce window will have one of their writes overwritten. In practice this matters approximately never for solo daily-driver use.
- **`useStrict` double-mount.** Some side-effects (audio chimes, debounced flushes) are written to be idempotent because of React 19 + StrictMode. Don't remove the guards.

## License

Private project. All rights reserved by the author.
