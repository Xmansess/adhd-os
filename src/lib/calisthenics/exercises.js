// Calisthenics exercise database.
//
// Each entry describes one rung of a progression ladder. The ladders are
// keyed by movement pattern; the trainer picks the level matching the user's
// current capacity (stored in `trainerState[pattern].level`).
//
// Schema:
//   id                — unique slug
//   pattern           — one of PATTERNS (see below)
//   level             — 'L0'..'L7' (ladder rung)
//   name              — display name
//   formCue           — one-sentence coaching cue shown during the set
//   measure           — 'reps' | 'hold_seconds'  (holds count time, not reps)
//   defaultTarget     — { sets, reps?|seconds?, rir? } — starting target the
//                       session builder uses unless overridden by a routine slot
//   equipmentNeeded   — array of equipment ids required (subset of EQUIPMENT)
//   parkOnly          — true if this can ONLY be done at a calisthenics park
//   homeOnly          — true if this is mainly a no-equipment home variant
//
// Equipment ids match `profile.equipment` in trainerProfile.

export const PATTERNS = [
  { id: 'horizontal_push', label: 'Horizontal push' },
  { id: 'vertical_push',   label: 'Vertical push'   },
  { id: 'dips',            label: 'Dips'            },
  { id: 'horizontal_pull', label: 'Horizontal pull' },
  { id: 'vertical_pull',   label: 'Vertical pull'   },
  { id: 'squat',           label: 'Squat / legs'    },
  { id: 'posterior',       label: 'Posterior chain' },
  { id: 'core',            label: 'Core'            },
];

export const EQUIPMENT = [
  { id: 'pull_up_bar',    label: 'Pull-up bar'    },
  { id: 'parallel_bars',  label: 'Parallel bars'  },
  { id: 'low_bar',        label: 'Low bar'        },
  { id: 'rings',          label: 'Rings'          },
];

// Friendly labels for level chips in the UI.
export const LEVEL_NAMES = {
  L0: 'Beginner I',
  L1: 'Beginner II',
  L2: 'Intermediate I',
  L3: 'Intermediate II',
  L4: 'Advanced I',
  L5: 'Advanced II',
  L6: 'Elite I',
  L7: 'Elite II',
};

export const EXERCISES = [
  // === Horizontal Push ===
  {
    id: 'hpush_l0', pattern: 'horizontal_push', level: 'L0',
    name: 'Wall push-up',
    formCue: 'Stand arm\'s length from a wall, feet planted, lower nose toward wall, push back slow.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 15, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l1', pattern: 'horizontal_push', level: 'L1',
    name: 'Incline push-up',
    formCue: 'Hands on bench or low bar, body straight from heel to head.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l2', pattern: 'horizontal_push', level: 'L2',
    name: 'Knee push-up',
    formCue: 'Knees down, hips in line with shoulders, lower 3s, push fast.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l3', pattern: 'horizontal_push', level: 'L3',
    name: 'Standard push-up',
    formCue: 'Hips in line with shoulders, lower 3s, push fast. Elbows ~45°.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l4', pattern: 'horizontal_push', level: 'L4',
    name: 'Diamond push-up',
    formCue: 'Hands together under chest, elbows close to ribs.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l5', pattern: 'horizontal_push', level: 'L5',
    name: 'Archer push-up',
    formCue: 'One arm bent, other straight to the side. Lower toward the bent arm.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpush_l6', pattern: 'horizontal_push', level: 'L6',
    name: 'One-arm push-up',
    formCue: 'Feet wider for balance, body tight, lower 3s — no twisting.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },

  // === Vertical Push ===
  {
    id: 'vpush_l0', pattern: 'vertical_push', level: 'L0',
    name: 'Pike push-up',
    formCue: 'Feet on ground, hips up, head between hands. Lower top of head to floor.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'vpush_l1', pattern: 'vertical_push', level: 'L1',
    name: 'Pike push-up, feet elevated',
    formCue: 'Feet on bench; press through shoulders, not chest.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'vpush_l2', pattern: 'vertical_push', level: 'L2',
    name: 'Wall handstand hold',
    formCue: 'Belly to wall, ribs tucked, breathe. Hold for time.',
    measure: 'hold_seconds', defaultTarget: { sets: 3, seconds: 30, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'vpush_l3', pattern: 'vertical_push', level: 'L3',
    name: 'Wall HSPU, partial',
    formCue: 'Lower a few inches and press up. Belly to wall.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'vpush_l4', pattern: 'vertical_push', level: 'L4',
    name: 'Wall HSPU, full range',
    formCue: 'Lower head to floor, press to full lockout. Slow eccentric.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'vpush_l5', pattern: 'vertical_push', level: 'L5',
    name: 'Freestanding HSPU',
    formCue: 'No wall. Stable handstand first, then press.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 3, rir: 2 },
    equipmentNeeded: [],
  },

  // === Dips ===
  {
    id: 'dips_l0', pattern: 'dips', level: 'L0',
    name: 'Bench dips, feet on floor',
    formCue: 'Hands on bench behind you, knees bent, lower until shoulders pass elbows.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'dips_l1', pattern: 'dips', level: 'L1',
    name: 'Bench dips, feet elevated',
    formCue: 'Feet on a second bench/chair. Lower under control, drive up.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'dips_l2', pattern: 'dips', level: 'L2',
    name: 'Parallel-bar dips (negatives)',
    formCue: 'Jump to top, lower 3–5s. Step off, repeat.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: ['parallel_bars'], parkOnly: true,
  },
  {
    id: 'dips_l3', pattern: 'dips', level: 'L3',
    name: 'Parallel-bar dips, full',
    formCue: 'Slight forward lean, lower until shoulders pass elbows, drive up.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: ['parallel_bars'], parkOnly: true,
  },
  {
    id: 'dips_l4', pattern: 'dips', level: 'L4',
    name: 'Weighted or ring dips',
    formCue: 'Weight belt or rings. Add load only when 12 clean reps unweighted.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: ['parallel_bars'], parkOnly: true,
  },

  // === Horizontal Pull ===
  {
    id: 'hpull_l0', pattern: 'horizontal_pull', level: 'L0',
    name: 'Doorway / band row',
    formCue: 'Door frame: hold edge, lean back, pull chest to fingers. Or anchored band.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'hpull_l1', pattern: 'horizontal_pull', level: 'L1',
    name: 'Inverted row, body angled up',
    formCue: 'Bar at chest height, body diagonal, pull chest to bar. Pinch shoulder blades.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: ['low_bar'],
  },
  {
    id: 'hpull_l2', pattern: 'horizontal_pull', level: 'L2',
    name: 'Inverted row, bar at hip',
    formCue: 'Bar at hip, body more horizontal, heels on ground.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: ['low_bar'],
  },
  {
    id: 'hpull_l3', pattern: 'horizontal_pull', level: 'L3',
    name: 'Inverted row, feet elevated',
    formCue: 'Feet on bench higher than the bar.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: ['low_bar'],
  },
  {
    id: 'hpull_l4', pattern: 'horizontal_pull', level: 'L4',
    name: 'Archer inverted row',
    formCue: 'Pull mostly to one side at a time. Switch each rep.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: ['low_bar'],
  },
  {
    id: 'hpull_l5', pattern: 'horizontal_pull', level: 'L5',
    name: 'One-arm inverted row',
    formCue: 'Single grip, body straight, pull chest up. Slow eccentric.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: ['low_bar'],
  },

  // === Vertical Pull ===
  {
    id: 'vpull_l0', pattern: 'vertical_pull', level: 'L0',
    name: 'Dead hang',
    formCue: 'Just hang. Shoulders pulled away from ears. Build grip + lats.',
    measure: 'hold_seconds', defaultTarget: { sets: 3, seconds: 20, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l1', pattern: 'vertical_pull', level: 'L1',
    name: 'Scapular pull-up',
    formCue: 'Arms straight, pull shoulder blades down/back. Tiny range, big stretch.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l2', pattern: 'vertical_pull', level: 'L2',
    name: 'Negative pull-up',
    formCue: 'Jump or step to chin-over-bar, lower 3–5s. Step off, repeat.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l3', pattern: 'vertical_pull', level: 'L3',
    name: 'Band-assisted pull-up',
    formCue: 'Loop band over bar, foot in loop. Less assistance over weeks.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l4', pattern: 'vertical_pull', level: 'L4',
    name: 'Standard pull-up',
    formCue: 'Overhand grip, chin over bar, no kipping. Slow descent.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l5', pattern: 'vertical_pull', level: 'L5',
    name: 'Chin-up',
    formCue: 'Palms facing you. Bigger bicep involvement.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l6', pattern: 'vertical_pull', level: 'L6',
    name: 'Weighted or archer pull-up',
    formCue: 'Add weight, OR shift weight to one side at the top.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'vpull_l7', pattern: 'vertical_pull', level: 'L7',
    name: 'One-arm pull-up progression',
    formCue: 'Assist with towel/finger on the other arm. Then unassisted.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 3, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },

  // === Squat / Legs ===
  {
    id: 'squat_l0', pattern: 'squat', level: 'L0',
    name: 'Assisted squat',
    formCue: 'Hold a pole or wall, sit back and down. Heels grounded.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 15, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l1', pattern: 'squat', level: 'L1',
    name: 'Bodyweight squat',
    formCue: 'Feet shoulder-width, knees track over toes, depth at-or-below parallel.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 20, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l2', pattern: 'squat', level: 'L2',
    name: 'Bulgarian split squat',
    formCue: 'Rear foot on bench, front knee tracks over toes. Each leg separately.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l3', pattern: 'squat', level: 'L3',
    name: 'Jump squat',
    formCue: 'Squat down, explode up, land soft. Reset between reps.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l4', pattern: 'squat', level: 'L4',
    name: 'Shrimp squat, assisted',
    formCue: 'One leg held behind by opposite arm; lower with support.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l5', pattern: 'squat', level: 'L5',
    name: 'Pistol squat, assisted',
    formCue: 'Hold a pole. One-leg squat, the other extended forward.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'squat_l6', pattern: 'squat', level: 'L6',
    name: 'Full pistol squat',
    formCue: 'No assist. Slow, controlled. Arms forward for balance.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },

  // === Posterior Chain ===
  {
    id: 'post_l0', pattern: 'posterior', level: 'L0',
    name: 'Glute bridge',
    formCue: 'On back, feet planted, drive hips up, squeeze glutes at top.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 15, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'post_l1', pattern: 'posterior', level: 'L1',
    name: 'Single-leg glute bridge',
    formCue: 'One foot planted, other leg extended. Same hip drive.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'post_l2', pattern: 'posterior', level: 'L2',
    name: 'Hip thrust on bench',
    formCue: 'Upper back on bench, weight or bodyweight, full hip extension.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 12, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'post_l3', pattern: 'posterior', level: 'L3',
    name: 'Nordic curl, assisted',
    formCue: 'Knees down, ankles anchored, lower forward with control, push up with hands.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'post_l4', pattern: 'posterior', level: 'L4',
    name: 'Full Nordic curl',
    formCue: 'No hand push. Lower with control, pull back up using hamstrings.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 5, rir: 2 },
    equipmentNeeded: [],
  },

  // === Core ===
  {
    id: 'core_l0', pattern: 'core', level: 'L0',
    name: 'Dead bug',
    formCue: 'On back, opposite arm and leg extend, lower back stays glued to floor.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'core_l1', pattern: 'core', level: 'L1',
    name: 'Plank',
    formCue: 'Forearms down, body straight, glutes tight, ribs tucked.',
    measure: 'hold_seconds', defaultTarget: { sets: 3, seconds: 40, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'core_l2', pattern: 'core', level: 'L2',
    name: 'Hollow body hold',
    formCue: 'Lower back pressed into floor, arms and legs up, eyes on toes.',
    measure: 'hold_seconds', defaultTarget: { sets: 3, seconds: 30, rir: 2 },
    equipmentNeeded: [],
  },
  {
    id: 'core_l3', pattern: 'core', level: 'L3',
    name: 'Hanging knee raise',
    formCue: 'Dead hang, knees to chest, slow lower. No swinging.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 10, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'core_l4', pattern: 'core', level: 'L4',
    name: 'Hanging leg raise',
    formCue: 'Straight legs to horizontal (or higher). Slow eccentric.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 8, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'core_l5', pattern: 'core', level: 'L5',
    name: 'Toes to bar',
    formCue: 'Bring toes all the way up to the bar. No kipping.',
    measure: 'reps', defaultTarget: { sets: 3, reps: 6, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
  {
    id: 'core_l6', pattern: 'core', level: 'L6',
    name: 'Front lever (tuck → straddle → full)',
    formCue: 'Body horizontal under bar. Start tucked, then advanced tuck, then straddle.',
    measure: 'hold_seconds', defaultTarget: { sets: 3, seconds: 8, rir: 2 },
    equipmentNeeded: ['pull_up_bar'],
  },
];

// Quick lookup helpers ------------------------------------------------

const byPatternLevel = new Map();
const byId = new Map();
for (const e of EXERCISES) {
  byId.set(e.id, e);
  byPatternLevel.set(`${e.pattern}::${e.level}`, e);
}

export function getExercise(pattern, level) {
  return byPatternLevel.get(`${pattern}::${level}`) || null;
}

export function getExerciseById(id) {
  return byId.get(id) || null;
}

// Ordered list of levels in a pattern's ladder (e.g. ['L0','L1','L2',...]).
export function levelsForPattern(pattern) {
  return EXERCISES
    .filter((e) => e.pattern === pattern)
    .map((e) => e.level)
    .sort();
}

// Step a level by +1/-1 within a pattern's ladder. Returns the same level if
// already at the boundary.
export function shiftLevel(pattern, level, delta) {
  const levels = levelsForPattern(pattern);
  const idx = levels.indexOf(level);
  if (idx < 0) return level;
  const next = Math.max(0, Math.min(levels.length - 1, idx + delta));
  return levels[next];
}

// Check if a user with the given equipment can perform the exercise.
export function exerciseAvailable(exercise, equipmentList = []) {
  if (!exercise.equipmentNeeded || exercise.equipmentNeeded.length === 0) return true;
  return exercise.equipmentNeeded.every((eq) => equipmentList.includes(eq));
}

// === Stick-figure animation mapping ===
//
// Each exercise is rendered as one of a small set of motion archetypes
// (see src/components/ExerciseAnimation.jsx). 48 exercises × 12 archetypes
// means many ladders share an animation — that's intentional; the form-cue
// text under the figure carries the variant nuance.
//
// Overrides per-exercise id take precedence; otherwise fall back to the
// pattern-level default.
const ANIMATION_OVERRIDES = {
  // Vertical push
  vpush_l2: 'handstand',   // Wall handstand hold
  vpush_l5: 'handstand',   // Freestanding HSPU — closer to handstand visually
  // Vertical pull
  vpull_l0: 'hang',        // Dead hang
  // Posterior chain
  post_l3: 'nordic',       // Nordic curl assisted
  post_l4: 'nordic',       // Full Nordic curl
  // Core
  core_l0: 'deadbug',
  core_l1: 'plank',
  core_l2: 'hollow',
  core_l6: 'lever',
};

const ANIMATION_BY_PATTERN = {
  horizontal_push: 'pushup',
  vertical_push:   'pike',
  dips:            'dip',
  horizontal_pull: 'row',
  vertical_pull:   'pullup',
  squat:           'squat',
  posterior:       'bridge',
  core:            'legraise',
};

export function getAnimationForExercise(exercise) {
  if (!exercise) return 'pushup';
  if (exercise.animation) return exercise.animation;
  if (ANIMATION_OVERRIDES[exercise.id]) return ANIMATION_OVERRIDES[exercise.id];
  return ANIMATION_BY_PATTERN[exercise.pattern] || 'pushup';
}

// Demo links --------------------------------------------------------
//
// We don't bundle exercise videos/images. Instead, every exercise opens a
// YouTube tutorial search built from its name. Robust against single videos
// going dead, zero curation, and the user gets several demos to choose from.
//
// Override per-exercise via `demoQuery` if a specific phrasing produces a
// better first result.

function defaultDemoQuery(exercise) {
  return `${exercise.name} calisthenics tutorial`;
}

export function getDemoQuery(exercise) {
  if (!exercise) return '';
  return exercise.demoQuery || defaultDemoQuery(exercise);
}

export function getDemoSearchUrl(exercise) {
  const q = getDemoQuery(exercise);
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

/**
 * Extract a YouTube video id from any of the common URL shapes.
 * Returns null if the string is not a recognisable YouTube link / id.
 *   - https://www.youtube.com/watch?v=ID
 *   - https://youtu.be/ID
 *   - https://www.youtube.com/embed/ID
 *   - https://m.youtube.com/watch?v=ID
 *   - bare 11-char id
 */
export function parseYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const s = input.trim();
  if (!s) return null;
  // Bare id heuristic: 11 chars, base64-url alphabet, no slashes.
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      // /watch?v=ID
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      // /embed/ID, /v/ID, /shorts/ID
      const m = u.pathname.match(/^\/(?:embed|v|shorts)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {}
  return null;
}

export function youtubeThumbUrl(videoId) {
  return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
}

export function youtubeEmbedUrl(videoId) {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
}
