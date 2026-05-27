// Pure helpers: ids, dates, formatting. No React, no DOM.

export const uid = () => Math.random().toString(36).slice(2, 11);

export const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const todayKey = () => dateKey(new Date());

// Whole-day gap between two dateKey strings (yyyy-mm-dd). Positive if `b` is after `a`.
// Used by the return ritual to detect a multi-day absence. Pure and DST-stable because
// it parses both ends to local midnight. Returns 0 if either input is missing.
export const daysBetweenDateKeys = (a, b) => {
  if (!a || !b) return 0;
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  if ([ay, am, ad, by, bm, bd].some(Number.isNaN)) return 0;
  return Math.round((new Date(by, bm - 1, bd) - new Date(ay, am - 1, ad)) / 86400000);
};

export const getLastNDays = (n) => {
  const out = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push(dateKey(d));
  }
  return out;
};

// Truthy when a stored completion entry counts as "fully done for that day".
// Handles both legacy shape (=== true) and the routine shape ({ done, subSteps }).
export const isCompletionDone = (entry) => entry === true || !!entry?.done;

export const getStreak = (completions) => {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (isCompletionDone(completions[dateKey(d)])) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
};

export const getLastNCount = (completions, n) => {
  let c = 0;
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (isCompletionDone(completions[dateKey(d)])) c++;
  }
  return c;
};

// Forgiving consistency signal — replaces fragile streaks. Counts how many of
// the last `window` days were completed. A single miss dents it; it never zeroes
// and never implies "failed". { done, window } so the UI can render "N of last M days".
export const forgivingSignal = (completions, window = 14) => ({
  done: getLastNCount(completions || {}, window),
  window,
});

// Habits can be scheduled to specific weekdays. Null/empty/missing daysOfWeek
// means "every day". JS getDay(): 0=Sun ... 6=Sat.
export const isHabitActiveOnDate = (habit, date = new Date()) => {
  const dow = habit?.daysOfWeek;
  if (!dow || !Array.isArray(dow) || dow.length === 0) return true;
  return dow.includes(date.getDay());
};

// Normalize a stored completion to { done, subSteps }, hiding the legacy
// `completions[date] === true` shape from the rest of the code.
export const readHabitCompletion = (habit, dKey) => {
  const raw = habit?.completions?.[dKey];
  if (raw === true) return { done: true, subSteps: {} };
  if (!raw) return { done: false, subSteps: {} };
  return { done: !!raw.done, subSteps: raw.subSteps || {} };
};

// Sub-step progress for the given day: how many of the habit's sub-steps are
// checked. Returns { done, total, allDone }. For habits without sub-steps:
// done = total = 0, allDone = false.
export const getHabitSubProgress = (habit, dKey) => {
  const subs = habit?.subSteps;
  if (!Array.isArray(subs) || subs.length === 0) return { done: 0, total: 0, allDone: false };
  const completion = readHabitCompletion(habit, dKey);
  const done = subs.reduce((n, s) => n + (completion.subSteps[s.id] ? 1 : 0), 0);
  return { done, total: subs.length, allDone: done === subs.length };
};

export const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Winding down';
};

export const formatTime = (d) => {
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
};

export const formatTimeShort = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const ampm = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

export const formatDate = (d) =>
  d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

export const getDayProgress = (d) => {
  const mins = d.getHours() * 60 + d.getMinutes();
  return Math.max(0, Math.min(1, (mins - 6 * 60) / (16 * 60)));
};

export const isSameMonth = (iso, ref) => {
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
};

export const isSameDay = (iso, ref) =>
  new Date(iso).toDateString() === ref.toDateString();

export const daysUntilDayOfMonth = (dayOfMonth) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const target = new Date(now.getFullYear(), now.getMonth(), Math.min(dayOfMonth, last));
  if (target >= now) return Math.round((target - now) / 86400000);
  const last2 = new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, Math.min(dayOfMonth, last2));
  return Math.round((next - now) / 86400000);
};

export const daysSince = (ms) => Math.floor((Date.now() - ms) / 86400000);

export const fmtMoney = (n, currency = '$') => {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const s = abs.toLocaleString(undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const postfix = ['֏', '₽'].includes(currency);
  return postfix ? `${sign}${s} ${currency}` : `${sign}${currency}${s}`;
};

export const CURRENCY_OPTIONS = ['$', '€', '£', '֏', '₽', '¥', '₹'];

// Parse "HH:MM" → minutes-since-midnight. Returns null for bad input.
export const parseHM = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

// Resolve which set of blocks applies to a given date. If the user has
// customized today specifically, use that override; otherwise fall back to the
// global template. Returns the array of blocks (never null).
export const blocksForDate = (dayPlans, defaults, dKey) => {
  const overrideBlocks = dayPlans?.[dKey]?.blocks;
  if (Array.isArray(overrideBlocks) && overrideBlocks.length > 0) return overrideBlocks;
  return defaults || [];
};

// Which time block does `now` fall into? Returns block or null.
export const currentTimeBlock = (blocks, now = new Date()) => {
  const m = now.getHours() * 60 + now.getMinutes();
  return blocks.find((b) => {
    const s = parseHM(b.start);
    const e = parseHM(b.end);
    if (s === null || e === null) return false;
    return m >= s && m < e;
  }) || null;
};
