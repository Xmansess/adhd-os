// Public surface of the calisthenics module.
// Views import from here so the inner file layout can change without ripples.

export {
  PATTERNS,
  EQUIPMENT,
  LEVEL_NAMES,
  EXERCISES,
  getExercise,
  getExerciseById,
  levelsForPattern,
  shiftLevel,
  exerciseAvailable,
  getDemoQuery,
  getDemoSearchUrl,
  parseYouTubeId,
  youtubeThumbUrl,
  youtubeEmbedUrl,
  getAnimationForExercise,
} from './exercises';

export {
  ROUTINES,
  ROUTINE_OPTIONS,
  getRoutine,
  pickRoutineDay,
} from './routines';

export {
  resolveExercise,
} from './substitutions';

export {
  buildOnboardingTestDay,
  inferStartingLevel,
  defaultStateForLevel,
} from './onboarding';

import { getRoutine, pickRoutineDay } from './routines';
import { getExercise, getExerciseById, shiftLevel, exerciseAvailable } from './exercises';
import { resolveExercise } from './substitutions';
import { buildOnboardingTestDay } from './onboarding';

/**
 * Build today's session draft.
 *
 * Returns:
 *   {
 *     dayLabel,            // "Push focus" etc.
 *     routineKey,
 *     estimatedMinutes,
 *     exercises: [{
 *       exerciseId, name, pattern, level, formCue, measure,
 *       target,             // { sets, reps|seconds, rir }
 *       note,
 *     }],
 *   }
 *
 * @param profile   trainerProfile
 * @param state     trainerState (per-pattern level)
 * @param history   workouts[] (just used for session-count to rotate days)
 */
export function buildSessionForToday(profile, state, history) {
  if (!profile) return null;

  // Onboarding overrides the regular routine for the first 14 days.
  if (profile.onboardingState === 'week1' || profile.onboardingState === 'pending') {
    return buildOnboardingSession(profile);
  }

  const routine = getRoutine(profile.routineKey);
  if (!routine) return null;

  // Pick the day based on how many sessions the user has logged under this
  // routine. Filtering by routineKey makes the rotation stable even if the
  // user switches routines mid-cycle.
  const sessionsDone = (history || []).filter(
    (s) => s.routineKey === profile.routineKey && s.status === 'done'
  ).length;
  const day = pickRoutineDay(profile.routineKey, sessionsDone);
  if (!day) return null;

  const equipment = profile.equipment || [];
  const exercises = [];
  for (const slot of day.slots) {
    let ex = null;
    if (slot.forceExerciseId) {
      ex = getExerciseById(slot.forceExerciseId);
    } else {
      const lvl = state?.[slot.pattern]?.level || 'L1';
      ex = getExercise(slot.pattern, lvl);
      // If the level-matched exercise can't be done with the user's equipment,
      // try walking down the ladder one rung at a time.
      let probeLevel = lvl;
      while (ex && !exerciseAvailable(ex, equipment)) {
        const sub = resolveExercise(ex, equipment);
        if (sub) { ex = sub; break; }
        probeLevel = shiftLevel(slot.pattern, probeLevel, -1);
        if (probeLevel === ex.level) break;
        ex = getExercise(slot.pattern, probeLevel);
      }
    }
    if (!ex) continue;
    const merged = mergeTarget(ex.defaultTarget, slot.target);
    exercises.push({
      exerciseId: ex.id,
      name: ex.name,
      pattern: ex.pattern,
      level: ex.level,
      formCue: ex.formCue,
      measure: ex.measure,
      target: merged,
      note: slot.note || '',
    });
  }

  return {
    dayLabel: day.label,
    routineKey: routine.id,
    routineDay: day.id,
    estimatedMinutes: routine.estimatedMinutes,
    exercises,
  };
}

function mergeTarget(base, override) {
  if (!override) return { ...base };
  // Override fills in fields that are set; null counts as "no target" (max reps).
  return { ...base, ...override };
}

function buildOnboardingSession(profile) {
  const day = buildOnboardingTestDay();
  const equipment = profile.equipment || [];
  const exercises = [];
  for (const slot of day.slots) {
    let ex = slot.forceExerciseId ? getExerciseById(slot.forceExerciseId) : null;
    if (ex && !exerciseAvailable(ex, equipment)) {
      const sub = resolveExercise(ex, equipment);
      if (sub) ex = sub;
      else ex = null;
    }
    if (!ex) continue;
    exercises.push({
      exerciseId: ex.id,
      name: ex.name,
      pattern: ex.pattern,
      level: ex.level,
      formCue: ex.formCue,
      measure: ex.measure,
      target: { sets: 1, reps: null, seconds: null, rir: 2 },
      note: slot.note || '',
    });
  }
  return {
    dayLabel: 'Onboarding test',
    routineKey: profile.routineKey,
    routineDay: 'onb-test',
    estimatedMinutes: 20,
    exercises,
    isOnboarding: true,
  };
}

/**
 * Total volume per pattern (sum of reps across all sets, or seconds for holds).
 * Used on the session summary screen. Only counts sets that have at least one
 * logged value — an empty set (user clicked through without entering reps/sec)
 * shouldn't contribute to the total.
 */
export function computeSessionVolume(session) {
  const out = {};
  for (const ex of session.exercises || []) {
    const key = ex.pattern;
    for (const s of ex.sets || []) {
      const hasReps = typeof s.reps === 'number';
      const hasSecs = typeof s.seconds === 'number';
      if (!hasReps && !hasSecs) continue;
      if (!out[key]) out[key] = { reps: 0, seconds: 0, sets: 0 };
      out[key].sets += 1;
      if (hasReps) out[key].reps += s.reps;
      if (hasSecs) out[key].seconds += s.seconds;
    }
  }
  return out;
}
