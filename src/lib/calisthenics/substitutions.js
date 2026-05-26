// Park ↔ home substitution map.
//
// When `profile.location === 'home'` (or required equipment is absent), the
// session builder swaps in the home variant. The map is by *exercise id* so
// each rung can route to its own most-faithful substitute.

import { getExerciseById, exerciseAvailable } from './exercises';

// Direct id → id substitutions for the most common park exercises.
// Keep these conservative — only swap when the pattern stays the same.
const DIRECT_SUBS = {
  // Vertical pull
  vpull_l0: null,            // dead hang has no good home variant; skip
  vpull_l1: null,
  vpull_l2: null,
  vpull_l3: null,
  vpull_l4: 'hpull_l3',      // standard pull-up → inverted row, feet elevated
  vpull_l5: 'hpull_l4',      // chin-up → archer inverted row
  vpull_l6: 'hpull_l5',
  vpull_l7: 'hpull_l5',

  // Dips
  dips_l2: 'dips_l1',        // negatives → bench dips feet elevated
  dips_l3: 'dips_l1',        // full → bench dips feet elevated
  dips_l4: 'dips_l1',        // weighted → bench dips feet elevated

  // Horizontal pull
  hpull_l1: null,            // inverted row needs a bar; fallback handled below
  hpull_l2: null,
  hpull_l3: null,

  // Core hangers
  core_l3: 'core_l2',        // hanging knee raise → hollow body hold
  core_l4: 'core_l2',
  core_l5: 'core_l2',
  core_l6: 'core_l2',
};

/**
 * Returns the exercise the user can actually perform given their equipment.
 * Falls back through the substitution map. If nothing fits, returns null —
 * the caller should drop the slot.
 */
export function resolveExercise(exercise, equipmentList = []) {
  if (!exercise) return null;
  if (exerciseAvailable(exercise, equipmentList)) return exercise;

  // Try the direct substitution first.
  const subId = DIRECT_SUBS[exercise.id];
  if (subId) {
    const sub = getExerciseById(subId);
    if (sub && exerciseAvailable(sub, equipmentList)) return sub;
  }
  // No equipment-free fallback available.
  return null;
}
