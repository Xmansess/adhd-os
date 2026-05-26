# ADHD OS

A daily-driver Life OS designed for ADHD brains. Tasks, habits, time blocks, books, education, money, notes, and a calisthenics trainer — all in one local-first React app.

Pocket Notebook aesthetic: warm cream paper, oxblood ink, serif headlines, no chrome.

## What's in here

- **Do** — quick capture, Top 3 priorities, day broken into time blocks, drag-and-drop scheduling, daily habits checklist
- **Focus** — Pomodoro timer with mid-session task switching, session logging, statistical estimate-calibration
- **Books** — currently-reading / backlog / finished with drag-and-drop, categories, attachments (PDFs via folder mode)
- **Education** — long-arc goals with sub-goal roadmaps you pin to today
- **Habits** — daily / weekly habits with routine sub-steps, days-of-week scheduling, streak tracking
- **Train** — calisthenics trainer: profile, 14-day onboarding, 48 exercises across 8 movement patterns with L0–L7 progression ladders, animated SVG demos, session player with per-set logging
- **Projects** — group related tasks
- **Money** — transactions, recurring costs, wishlist, categories, monthly review
- **Notes** — labeled notes with attachments, linked tasks
- **Trash** — 7-day soft delete with restore
- **Settings** — time blocks, storage, credit explanation

A "credits" ledger ticks up as you complete things — tasks, habits, workouts, money logged. Not gamified, just a small running signal of activity.

## Stack

- Vite + React 19 + Tailwind v3
- localStorage for the cache, File System Access API for a real-files-on-disk source of truth
- No backend, no database, no API keys, no telemetry by default
- ~500 KB gzipped, builds in ~1 second

## Storage

By default the app keeps data in your browser's localStorage. Open Settings → Storage to "Connect a folder" — the app then mirrors every change to plain JSON files in that folder. Drop the folder inside iCloud Drive / Dropbox / OneDrive and you have passive sync between your devices.

Browser support for the folder option: Chromium-based browsers (Chrome, Edge, Brave, Opera). Firefox and Safari users get localStorage-only.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Build

```bash
npm run build
# dist/ contains the static files to deploy anywhere
```

## License

Private project. All rights reserved by the author.
