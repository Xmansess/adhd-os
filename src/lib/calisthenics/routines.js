// Routine templates from spec section 4.
//
// Each routine is a list of "days". The builder picks the next day based on
// how many sessions have been logged this cycle. Days reference *patterns*,
// not specific exercises — the exercise at the user's current level for that
// pattern gets pulled at session-build time.
//
// Slot shape:
//   pattern   — must match one of PATTERNS in exercises.js
//   target    — optional override of the exercise's defaultTarget
//   note      — optional UI hint (e.g. "per leg")

export const ROUTINES = {
  // Beginner — 3 sessions/week, same full-body workout each time.
  'beginner-3d': {
    id: 'beginner-3d',
    label: 'Beginner · 3 days/week',
    description: 'Same full-body workout each session. 48h rest between.',
    estimatedMinutes: 30,
    cycleLengthDays: 7,
    daysPerWeek: 3,
    days: [
      {
        id: 'A',
        label: 'Full body',
        slots: [
          { pattern: 'horizontal_push', target: { sets: 3, reps: null, rir: 2 }, note: 'max reps with RIR 2' },
          { pattern: 'horizontal_pull', target: { sets: 3, reps: null, rir: 2 }, note: 'max reps with RIR 2' },
          { pattern: 'squat',           target: { sets: 3, reps: 18, rir: 2 } },
          { pattern: 'vertical_pull',   target: { sets: 3, seconds: 25, rir: 2 }, note: 'or scapular pulls' },
          { pattern: 'core',            target: { sets: 3, seconds: 40, rir: 2 } },
          { pattern: 'posterior',       target: { sets: 3, reps: 15, rir: 2 } },
        ],
      },
    ],
  },

  // Intermediate — 4 sessions/week, upper/lower-ish split.
  'intermediate-4d': {
    id: 'intermediate-4d',
    label: 'Intermediate · 4 days/week',
    description: 'Upper/lower split with skills + conditioning.',
    estimatedMinutes: 45,
    cycleLengthDays: 7,
    daysPerWeek: 4,
    days: [
      {
        id: 'A',
        label: 'Push focus',
        slots: [
          { pattern: 'vertical_push',   target: { sets: 4, reps: 8, rir: 2 } },
          { pattern: 'dips',            target: { sets: 4, reps: 6, rir: 2 } },
          { pattern: 'vertical_pull',   target: { sets: 4, reps: null, rir: 2 }, note: 'max reps' },
          { pattern: 'horizontal_pull', target: { sets: 3, reps: 10, rir: 2 } },
          { pattern: 'core',            target: { sets: 3, reps: 10, rir: 2 } },
        ],
      },
      {
        id: 'B',
        label: 'Lower + core',
        slots: [
          { pattern: 'squat',     target: { sets: 4, reps: 10, rir: 2 }, note: 'per leg if split squat' },
          { pattern: 'squat',     target: { sets: 3, reps: 12, rir: 2 }, note: 'jump variant' },
          { pattern: 'posterior', target: { sets: 3, reps: 12, rir: 2 } },
          { pattern: 'core',      target: { sets: 3, seconds: 30, rir: 2 } },
        ],
      },
      {
        id: 'C',
        label: 'Pull focus',
        slots: [
          { pattern: 'vertical_pull',   target: { sets: 5, reps: 5, rir: 2 } },
          { pattern: 'horizontal_pull', target: { sets: 4, reps: 8, rir: 2 } },
          { pattern: 'horizontal_push', target: { sets: 4, reps: 12, rir: 2 } },
          { pattern: 'dips',            target: { sets: 3, reps: 8, rir: 2 } },
          { pattern: 'core',            target: { sets: 3, seconds: 40, rir: 2 } },
        ],
      },
      {
        id: 'D',
        label: 'Skills + conditioning',
        slots: [
          { pattern: 'vertical_push', target: { sets: 3, seconds: 30, rir: 2 }, note: 'handstand hold practice' },
          { pattern: 'squat',         target: { sets: 4, reps: 5, rir: 2 }, note: 'pistol progression, per leg' },
          { pattern: 'core',          target: { sets: 4, reps: 8, rir: 2 } },
          { pattern: 'posterior',     target: { sets: 3, reps: 10, rir: 2 } },
        ],
      },
    ],
  },

  // Daily habit — 6 sessions/week, short, alternating push/pull. ADHD-friendly.
  'daily-habit': {
    id: 'daily-habit',
    label: 'Daily habit · 6 days/week',
    description: 'Same time, short, predictable. Alternates push/pull. Day 7 = walk + mobility.',
    estimatedMinutes: 20,
    cycleLengthDays: 7,
    daysPerWeek: 6,
    days: [
      {
        id: 'A',
        label: 'Push',
        slots: [
          { pattern: 'horizontal_push', target: { sets: 3, reps: 8, rir: 2 } },
          { pattern: 'vertical_push',   target: { sets: 3, reps: 6, rir: 2 } },
          { pattern: 'dips',            target: { sets: 3, reps: 6, rir: 2 } },
          { pattern: 'core',            target: { sets: 3, seconds: 30, rir: 2 } },
        ],
      },
      {
        id: 'B',
        label: 'Pull',
        slots: [
          { pattern: 'vertical_pull',   target: { sets: 3, reps: null, rir: 2 }, note: 'max reps' },
          { pattern: 'horizontal_pull', target: { sets: 3, reps: 8, rir: 2 } },
          { pattern: 'squat',           target: { sets: 3, reps: 15, rir: 2 } },
          { pattern: 'core',            target: { sets: 3, seconds: 20, rir: 2 } },
        ],
      },
    ],
  },
};

/**
 * Pick which day of a routine the user should do today.
 * Uses a count-based rotation, not calendar-based, so missed days don't skip
 * exercises — you just come back to the next slot in the cycle.
 *
 * @param routineKey   one of the keys in ROUTINES
 * @param sessionsDone how many sessions have been completed under this routine
 * @returns one of routine.days
 */
export function pickRoutineDay(routineKey, sessionsDone = 0) {
  const r = ROUTINES[routineKey];
  if (!r) return null;
  const idx = sessionsDone % r.days.length;
  return r.days[idx];
}

export function getRoutine(routineKey) {
  return ROUTINES[routineKey] || null;
}

export const ROUTINE_OPTIONS = Object.values(ROUTINES).map((r) => ({
  value: r.id,
  label: r.label,
  description: r.description,
}));
