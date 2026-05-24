// Storage layer.
//
// - localStorage is always the fast cache + fallback.
// - If a folder is connected via fileStorage (File System Access API),
//   writes are mirrored to a JSON file in that folder, and reads prefer disk.
// - All call sites keep the same async signatures, so the persistence backend
//   can swap (IndexedDB, backend API, etc.) later without view changes.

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

export const safeGet = async (key) => {
  // Prefer disk when a folder is connected
  try {
    const f = await fs();
    if (f.isConnected()) {
      const fromDisk = await f.readForKey(key);
      if (fromDisk !== null && fromDisk !== undefined) {
        // Mirror into cache so synchronous code paths see consistent data
        try { window.localStorage?.setItem(key, JSON.stringify(fromDisk)); } catch {}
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
  // Always write to localStorage immediately (fast, synchronous on flush)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(val));
    }
  } catch (e) {
    console.error('[storage] localStorage write failed for', key, e);
  }
  // Mirror to disk (best-effort, doesn't block UI)
  try {
    const f = await fs();
    if (f.isConnected()) {
      await f.writeForKey(key, val);
    }
  } catch (e) {
    console.error('[storage] disk write failed for', key, e);
  }
};
