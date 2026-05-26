import { useState } from 'react';
import { Dumbbell, ChevronDown, ChevronRight, Trash2, Calendar, Clock } from 'lucide-react';
import { PATTERNS, computeSessionVolume, EXERCISES, getAnimationForExercise } from '../lib/calisthenics';
import ExerciseAnimation from '../components/ExerciseAnimation';

// History snapshots store name + pattern + level (not the exerciseId, by
// design — names are stable, ids aren't guaranteed across data revisions).
// Look up the live exercise by name for animation + form-cue display.
function lookupExercise(loggedEx) {
  return EXERCISES.find((e) => e.name === loggedEx.name && e.pattern === loggedEx.pattern) || null;
}

function patternLabel(id) {
  const p = PATTERNS.find((x) => x.id === id);
  return p ? p.label : id;
}

// Friendly label for a routine-day code. The onboarding test session uses the
// 'onb-test' day id which doesn't read well as "Day onb-test"; show it as the
// actual session label instead.
export function formatRoutineDay(day) {
  if (!day) return 'Session';
  if (day === 'onb-test') return 'Onboarding test';
  return `Day ${day}`;
}

function fmtDate(ms) {
  if (!ms) return '';
  return new Date(ms).toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

/**
 * Reverse-chrono list of completed sessions. Each row expands to show the
 * per-exercise sets that were logged.
 */
export default function TrainHistoryView({ workouts, onDelete }) {
  const [openId, setOpenId] = useState(null);
  const sessions = (workouts || [])
    .filter((w) => w.status === 'done')
    .sort((a, b) => (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0));

  if (sessions.length === 0) {
    return (
      <div className="pn-card px-6 py-10 text-center">
        <Dumbbell className="w-6 h-6 text-ink-300 mx-auto" />
        <p className="font-display italic text-[15px] text-ink mt-2">No sessions logged yet.</p>
        <p className="text-[12px] text-ink-300 mt-1 italic">Finish a session and it lands here.</p>
      </div>
    );
  }

  return (
    <div>
      {sessions.map((w) => {
        const open = openId === w.id;
        const volume = computeSessionVolume(w);
        const totalSets = (w.exercises || []).reduce((sum, ex) => sum + (ex.sets?.length || 0), 0);
        const totalReps = Object.values(volume).reduce((s, v) => s + v.reps, 0);
        return (
          <div key={w.id} className="border-b border-paper-300/60">
            <button
              onClick={() => setOpenId(open ? null : w.id)}
              className="w-full flex items-start gap-3 py-3 text-left group"
            >
              <Dumbbell className="w-4 h-4 text-oxblood-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="font-display italic text-[15px] text-ink">
                  {formatRoutineDay(w.routineDay)}{w.dayLabel && w.dayLabel !== formatRoutineDay(w.routineDay) ? ` · ${w.dayLabel}` : ''}
                </div>
                <div className="font-mono text-[10px] text-ink-300 tabular-nums flex items-center gap-3 mt-0.5 flex-wrap">
                  <span className="flex items-center gap-1"><Calendar className="w-2.5 h-2.5" /> {fmtDate(w.completedAt || w.createdAt)}</span>
                  {w.durationMinutes ? <span className="flex items-center gap-1"><Clock className="w-2.5 h-2.5" /> {w.durationMinutes}m</span> : null}
                  <span>{totalSets} sets · {totalReps} reps</span>
                  {w.difficultyPost && <span>RPE {w.difficultyPost}/10</span>}
                </div>
              </div>
              {open ? <ChevronDown className="w-3.5 h-3.5 text-ink-300 flex-shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-ink-300 flex-shrink-0" />}
            </button>

            {open && (
              <div className="ml-7 mb-3 pl-3 border-l border-paper-300/60 space-y-2">
                {(w.exercises || []).map((ex, i) => {
                  const full = lookupExercise(ex);
                  return (
                    <div key={i} className="grid grid-cols-[48px_1fr] gap-2 items-start">
                      {full && (
                        <div className="pn-card p-0.5" style={{ background: 'rgba(255,255,255,0.5)' }}>
                          <ExerciseAnimation animation={getAnimationForExercise(full)} title={ex.name} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-display italic text-[13px] text-ink">{ex.name}</span>
                          <span className="font-mono text-[10px] text-ink-300">{ex.level} · {patternLabel(ex.pattern)}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {(ex.sets || []).map((s, j) => (
                            <span key={j} className="font-mono text-[11px] tabular-nums px-1.5 py-0.5 bg-paper-100/40 border border-paper-300/60 text-ink-500">
                              {s.reps != null ? `${s.reps}r` : `${s.seconds}s`}{s.rir != null ? ` · RIR ${s.rir}` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {(w.sorenessFlags || []).length > 0 && (
                  <div className="font-display italic text-[11px] text-ink-300">
                    soreness: {w.sorenessFlags.join(', ')}
                  </div>
                )}
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => { if (confirm('Delete this session?')) onDelete(w.id); }}
                    className="text-[11px] font-display italic text-ink-300 hover:text-oxblood-500 flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3 h-3" /> delete
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
