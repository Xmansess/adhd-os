// Storage layer.
//
// Three backends, in priority order on read:
//   1. localStorage  — always the fast cache + offline-first fallback.
//   2. GitHub repo   — when cloud sync is enabled (see syncEngine). Source of
//                       truth across devices. Writes are debounced into commits.
//   3. Local folder  — File System Access API for Chromium desktop users who
//                       want real files on disk. Mutually exclusive with cloud
//                       sync (UI enforces one or the other).
//
// safeGet/safeSet keep their async signatures so call sites (App.jsx etc.)
// don't need to know which backend is active.

export const KEYS = {
  tasks:         'adhd-os:tasks',
  habits:        'adhd-os:habits',
  notes:         'adhd-os:notes',
  focus:         'adhd-os:focus',
  transactions:  'adhd-os:transactions',
  recurring:     'adhd-os:recurring',
  wishlist:      'adhd-os:wishlist',
  categories:    'adhd-os:categories',
  moneySettings: 'adhd-os:money-settings',
  projects:      'adhd-os:projects',
  books:         'adhd-os:books',
  goals:         'adhd-os:goals',
  top3:          'adhd-os:top3',
  timeBlocks:    'adhd-os:time-blocks',
  bookProgress:  'adhd-os:book-progress',  // { [yyyy-mm-dd]: { [bookId]: pagesRead } }
  goalProgress:  'adhd-os:goal-progress',  // { [yyyy-mm-dd]: { [subgoalId]: true } }
  playlists:     'adhd-os:playlists',
  dayPlans:      'adhd-os:day-plans',     // per-day block overrides: { [yyyy-mm-dd]: { blocks: [...] } }
  // Calisthenics trainer ("Train" tab):
  //   trainerProfile — { level, daysPerWeek, location, equipment, sessionLengthMinutes, goals, limits, routineKey, onboardingState, onboardingStartedAt }
  //   trainerState   — per-pattern progression: { [pattern]: { level, sinceSessions, lastProgressedAt } }
  //   workouts       — session log array (full set-by-set history)
  trainerProfile: 'adhd-os:trainer-profile',
  trainerState:  'adhd-os:trainer-state',
  workouts:      'adhd-os:workouts',
  // User-curated demo videos per exercise:
  //   { [exerciseId]: { provider: 'youtube', videoId: string, addedAt: ms } }
  trainerDemos:  'adhd-os:trainer-demos',
  trash:         'adhd-os:trash',
  // Trash entries: { id, kind, payload, context?, deletedAt }
  // Where kind ∈ task | note | book | habit | project | goal | subgoal |
  //              transaction | recurring | wishlist | category | playlist.
  // payload is the full original item so restore can re-insert it intact.
  // context only used by nested kinds (e.g. subgoal carries its goalId).
  // Auto-purged after 7 days.
};

export const DEFAULT_TIME_BLOCKS = [
  { id: 'morning',   label: 'Morning',   start: '06:00', end: '12:00', color: 'amber'   },
  { id: 'midday',    label: 'Midday',    start: '12:00', end: '15:00', color: 'orange'  },
  { id: 'afternoon', label: 'Afternoon', start: '15:00', end: '18:00', color: 'sky'     },
  { id: 'evening',   label: 'Evening',   start: '18:00', end: '22:00', color: 'indigo'  },
];

// Lazy-import the file storage to avoid a circular dep (fileStorage imports KEYS from here).
let _fs = null;
async function fs() {
  if (_fs) return _fs;
  _fs = await import('./fileStorage');
  return _fs;
}

// Lazy-import the sync engine for the same reason (it imports KEYS from here).
let _sync = null;
async function sync() {
  if (_sync) return _sync;
  _sync = await import('./syncEngine');
  return _sync;
}

// Lazy-import the cloud sync engine (ADHD OS backend). Same shape as the
// GitHub sync engine — mutually exclusive at the mode-resolver level.
let _cloud = null;
async function cloud() {
  if (_cloud) return _cloud;
  _cloud = await import('./cloudSync');
  return _cloud;
}

// Per-key meta-timestamp tracking. Stored as a single JSON blob in localStorage
// under META_KEY so we can detect "disk file is older than what we last wrote
// in this browser" on reconnect, and warn before the user clobbers fresh edits.
const META_KEY = 'adhd-os:meta:savedAt';

function readMeta() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMeta(meta) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {}
}

/** Returns the last-write timestamp for a key in this browser, or null. */
export function getSavedAt(key) {
  const meta = readMeta();
  return meta[key] || null;
}

// --- Device-local "last opened" tracker (return ritual) ----------------
// Deliberately OUTSIDE the KEYS map so safeSet never mirrors it to GitHub/disk.
// The return ritual must answer "when did THIS device last open" — syncing it
// would let a phone-open reset the laptop's gap and mis-fire the welcome.
const LAST_OPENED_KEY = 'adhd-os:device:lastOpenedAt';

/** Returns the last-open dateKey string for this device, or null on first ever open. */
export function getLastOpened() {
  try { return window.localStorage?.getItem(LAST_OPENED_KEY) || null; } catch { return null; }
}

/** Record that this device opened on `dKey` (a yyyy-mm-dd string). */
export function setLastOpened(dKey) {
  try { window.localStorage?.setItem(LAST_OPENED_KEY, dKey); } catch {}
}

export const safeGet = async (key) => {
  // Prefer disk when a folder is connected
  try {
    const f = await fs();
    if (f.isConnected()) {
      const fromDisk = await f.readForKey(key);
      if (fromDisk !== null && fromDisk !== undefined) {
        // Only mirror into the cache if the cache value differs.
        // Saves N redundant writes on a fresh boot (one per key).
        try {
          const newStr = JSON.stringify(fromDisk);
          const cached = window.localStorage?.getItem(key);
          if (cached !== newStr) {
            window.localStorage?.setItem(key, newStr);
          }
        } catch {}
        return fromDisk;
      }
    }
  } catch (e) {
    console.error('[storage] disk read failed for', key, e);
  }
  // Fall back to localStorage
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const v = window.localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

export const safeSet = async (key, val) => {
  // Always write to localStorage immediately (fast, synchronous on flush).
  // This is the canonical "data is saved" moment — everything else is mirror.
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(val));
      const meta = readMeta();
      meta[key] = Date.now();
      writeMeta(meta);
    }
  } catch (e) {
    console.error('[storage] localStorage write failed for', key, e);
  }
  // Mirror to GitHub if GitHub sync is enabled. Debounced + non-blocking.
  // GitHub sync and ADHD OS cloud sync are mutually exclusive — `getSyncMode()`
  // gates which one engages. Both are debounced inside their own engines.
  try {
    const s = await sync();
    if (s.isEnabled()) {
      s.noteDirty(key, val);
    }
  } catch (e) {
    console.error('[storage] sync engine write failed for', key, e);
  }
  // Mirror to the ADHD OS cloud backend if cloud sync is enabled.
  try {
    const c = await cloud();
    if (c.isEnabled()) {
      c.noteDirty(key, val);
    }
  } catch (e) {
    console.error('[storage] cloud sync write failed for', key, e);
  }
  // Mirror to disk if a folder is connected (legacy path; only meaningful
  // when cloud sync is OFF — the UI enforces this).
  try {
    const f = await fs();
    if (f.isConnected()) {
      await f.writeForKey(key, val);
    }
  } catch (e) {
    console.error('[storage] disk write failed for', key, e);
  }
};
