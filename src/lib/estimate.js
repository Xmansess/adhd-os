// Time-estimation helpers. Pure functions, no React.
//
// Schema additions on each task:
//   estimatedMinutes : number | null
//   focusSessions   : Array<{ startedAt: number, endedAt: number }>
//
// Sessions are appended by App.jsx whenever a Focus run ends on a task
// (stop / mark-done / timer-complete / break-starts). One task can have
// many sessions across days.

// Sum of all completed focus sessions, in minutes (fractional).
export function getActualMinutes(task) {
  const sessions = task?.focusSessions || [];
  const ms = sessions.reduce((sum, s) => {
    const start = s.startedAt;
    const end = s.endedAt;
    if (!start || !end || end <= start) return sum;
    return sum + (end - start);
  }, 0);
  return ms / 60000;
}

// Human-readable duration. 5 -> "5m", 65 -> "1h 5m", 0.4 -> "<1m"
export function fmtMins(mins) {
  if (mins == null || Number.isNaN(mins)) return '';
  if (mins < 1) return '<1m';
  const total = Math.round(mins);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// Compact ("30m", "1h30m"). Used for tiny badges where space matters.
export function fmtMinsTight(mins) {
  if (mins == null || Number.isNaN(mins)) return '';
  if (mins < 1) return '<1m';
  const total = Math.round(mins);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${m}m`;
}

const MIN_SAMPLE = 3;     // need at least this many completed tasks before showing calibration
const RECENT_N    = 20;   // only weight the most recent N (don't let old patterns dominate forever)

// Compute a calibration ratio for completed tasks with BOTH an estimate AND focus sessions.
// Returns null if sample too small.
// Optional `predicate` filters which tasks contribute (e.g. only this project's tasks).
//
//   { ratio:    average actual/estimate,
//     median:   median actual/estimate (more robust to outliers),
//     count:    number of contributing tasks,
//     direction: 'undershoot' | 'overshoot' | 'accurate' }
//
// "undershoot" means the estimate was lower than actual (you finish late).
export function getCalibration(tasks, predicate) {
  const all = (tasks || []).filter((t) => {
    if (t.status !== 'done') return false;
    if (!t.estimatedMinutes || t.estimatedMinutes <= 0) return false;
    if (!t.focusSessions || t.focusSessions.length === 0) return false;
    return predicate ? predicate(t) : true;
  });

  // Sort by completedAt or createdAt descending, take the most recent N.
  const recent = [...all]
    .sort((a, b) => (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0))
    .slice(0, RECENT_N);

  if (recent.length < MIN_SAMPLE) return null;

  const ratios = recent.map((t) => getActualMinutes(t) / t.estimatedMinutes);
  const mean = ratios.reduce((s, r) => s + r, 0) / ratios.length;

  const sorted = [...ratios].sort((a, b) => a - b);
  const median = sorted.length % 2
    ? sorted[(sorted.length - 1) / 2]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;

  let direction = 'accurate';
  if (mean > 1.15) direction = 'undershoot';
  else if (mean < 0.85) direction = 'overshoot';

  return { ratio: mean, median, count: recent.length, direction };
}

// Convenience: returns calibrated realistic minutes for an estimate, using
// the median ratio (less skewed by single bad outliers). Returns the input
// unchanged when there's no calibration data.
export function realisticMinutes(estimateMinutes, calibration) {
  if (!estimateMinutes || !calibration || !calibration.median) return estimateMinutes;
  return estimateMinutes * calibration.median;
}

// Sum of estimates for a list of tasks (skips nulls).
export function sumEstimates(tasks) {
  return (tasks || []).reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
}

// Sum of actuals (computed from focusSessions) for a list of tasks.
export function sumActuals(tasks) {
  return (tasks || []).reduce((s, t) => s + getActualMinutes(t), 0);
}
