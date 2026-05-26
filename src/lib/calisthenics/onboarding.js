// First-14-days onboarding flow (spec section 9).
//
// Goal: figure out the user's starting level on each pattern by running a
// test-set protocol at L1 of each pattern. The result writes to
// trainerState[pattern].level — which the regular routine engine then reads.
//
// onboardingState transitions:
//   pending → week1 (after profile saved)
//   week1   → week2 (after 3 test sessions done)
//   week2   → done  (after 3 ramp sessions done)

import { getExercise, PATTERNS } from './exercises';

// The 6 patterns we test for starting level. Posterior + Core get baseline L1.
const TEST_PATTERNS = [
  'horizontal_push',
  'vertical_push',
  'horizontal_pull',
  'vertical_pull',
  'squat',
  'core',
];

/**
 * Build a test-day workout: do L1 of each pattern, "max reps" with RIR 2.
 * Result reps map to a starting level via inferStartingLevel().
 */
export function buildOnboardingTestDay() {
  return {
    id: 'onb-test',
    label: 'Onboarding test',
    description: 'Max reps at L1 of each pattern. Used to set your starting level.',
    slots: TEST_PATTERNS.map((p) => {
      const ex = getExercise(p, 'L1') || getExercise(p, 'L0');
      return {
        pattern: p,
        target: { sets: 1, reps: null, seconds: ex?.measure === 'hold_seconds' ? null : null, rir: 2 },
        note: 'max reps at this level',
        forceExerciseId: ex?.id,
      };
    }),
  };
}

/**
 * Infer a starting level from a test-set result. Conservative thresholds —
 * we want the user to feel competent on day 1, not crushed.
 *
 * For "reps"-measured patterns:
 *   <  5 reps → L0
 *   5–9 reps → L1
 *  10–14 reps → L2
 *  15–19 reps → L3
 *  20+ reps  → L4
 *
 * For "hold_seconds"-measured patterns:
 *   < 15s → L0
 *  15–29s → L1
 *  30–44s → L2
 *  45–59s → L3
 *  60+s  → L4
 */
export function inferStartingLevel(measure, value) {
  if (measure === 'hold_seconds') {
    if (value < 15) return 'L0';
    if (value < 30) return 'L1';
    if (value < 45) return 'L2';
    if (value < 60) return 'L3';
    return 'L4';
  }
  // reps
  if (value < 5)  return 'L0';
  if (value < 10) return 'L1';
  if (value < 15) return 'L2';
  if (value < 20) return 'L3';
  return 'L4';
}

/**
 * Bring all patterns to a sensible default state when the user skips
 * onboarding. Uses the profile level as a rough anchor.
 */
export function defaultStateForLevel(profileLevel) {
  const map = {
    beginner:     'L1',
    intermediate: 'L3',
    advanced:     'L5',
  };
  const level = map[profileLevel] || 'L1';
  const out = {};
  for (const p of PATTERNS) {
    out[p.id] = { level, sinceSessions: 0, lastProgressedAt: null };
  }
  return out;
}
