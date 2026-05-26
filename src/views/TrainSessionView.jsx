import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft, Play, Pause, Check, X, Clock, ArrowRight, Save, Sparkles, AlertCircle,
} from 'lucide-react';
import { LEVEL_NAMES, PATTERNS, computeSessionVolume, getExerciseById, getAnimationForExercise } from '../lib/calisthenics';
import ExerciseAnimation from '../components/ExerciseAnimation';

// Three-phase session player: pre-session → exercise loop → summary.
//
// The session is constructed by the caller via buildSessionForToday() and
// passed in as `draft`. We mutate a local "log" while the user works, then
// commit via onComplete() on save.

const REST_DEFAULT = 90; // seconds
const RIR_OPTS = [0, 1, 2, 3, 4, 5];

function fmtClock(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function patternLabel(id) {
  const p = PATTERNS.find((x) => x.id === id);
  return p ? p.label : id;
}

export default function TrainSessionView({ draft, profile, onComplete, onCancel }) {
  const [phase, setPhase] = useState('pre'); // 'pre' | 'exercise' | 'summary'
  const [energy, setEnergy] = useState(7);
  const [soreness, setSoreness] = useState('');
  const [difficulty, setDifficulty] = useState(6);
  const [exIndex, setExIndex] = useState(0);
  const [startedAt, setStartedAt] = useState(null);

  // Per-exercise live log. Seeded from draft.target.
  const [log, setLog] = useState(() => (draft?.exercises || []).map((ex) => ({
    exerciseId: ex.exerciseId,
    name: ex.name,
    pattern: ex.pattern,
    level: ex.level,
    target: ex.target,
    sets: Array.from({ length: ex.target.sets || 3 }, () => ({ reps: null, seconds: null, rir: 2 })),
    notes: '',
  })));

  // Rest timer
  const [restSeconds, setRestSeconds] = useState(REST_DEFAULT);
  const [restRunning, setRestRunning] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!restRunning) return;
    timerRef.current = setInterval(() => {
      setRestSeconds((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          setRestRunning(false);
          // light beep — uses Web Audio so no asset file
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const o = ctx.createOscillator(); const g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.frequency.value = 660; g.gain.value = 0.15;
            o.start(); o.stop(ctx.currentTime + 0.18);
          } catch {}
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [restRunning]);

  const start = () => {
    setStartedAt(Date.now());
    setPhase('exercise');
  };

  const updateSet = (setIdx, patch) => {
    setLog((prev) => prev.map((ex, i) => {
      if (i !== exIndex) return ex;
      const sets = ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s));
      return { ...ex, sets };
    }));
  };
  const addSet = () => {
    setLog((prev) => prev.map((ex, i) => (
      i === exIndex ? { ...ex, sets: [...ex.sets, { reps: null, seconds: null, rir: 2 }] } : ex
    )));
  };
  const removeSet = (setIdx) => {
    setLog((prev) => prev.map((ex, i) => (
      i === exIndex ? { ...ex, sets: ex.sets.filter((_, j) => j !== setIdx) } : ex
    )));
  };

  const startRest = (seconds = REST_DEFAULT) => {
    setRestSeconds(seconds);
    setRestRunning(true);
  };
  const stopRest = () => {
    setRestRunning(false);
    setRestSeconds(REST_DEFAULT);
  };

  const next = () => {
    stopRest();
    if (exIndex < log.length - 1) {
      setExIndex(exIndex + 1);
    } else {
      setPhase('summary');
    }
  };
  const back = () => {
    if (exIndex > 0) setExIndex(exIndex - 1);
  };

  const save = () => {
    const durationMinutes = startedAt ? Math.round((Date.now() - startedAt) / 60000) : 0;
    onComplete({
      energyPre: energy,
      difficultyPost: difficulty,
      sorenessFlags: soreness ? [soreness] : [],
      durationMinutes,
      exercises: log.map((ex) => ({
        name: ex.name,
        pattern: ex.pattern,
        level: ex.level,
        sets: ex.sets.filter((s) => (s.reps != null || s.seconds != null)),
        notes: ex.notes || '',
      })),
    });
  };

  // === Pre-session ===
  if (phase === 'pre') {
    return (
      <div className="space-y-6 max-w-xl">
        <header>
          <button onClick={onCancel} className="font-display italic text-[12px] text-ink-300 hover:text-ink flex items-center gap-1 mb-3">
            <ChevronLeft className="w-3 h-3" /> back
          </button>
          <div className="eyebrow">Today's session</div>
          <h1 className="font-display italic text-[28px] text-ink leading-tight">{draft.dayLabel}</h1>
          <div className="font-mono text-[11px] text-ink-300 tabular-nums mt-1">
            {draft.exercises.length} exercises · ~{draft.estimatedMinutes} min
          </div>
        </header>

        {profile?.limits && (
          <div className="pn-card p-3 flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
            <div className="text-[12px] text-ink-500">
              <div className="font-display italic text-ink mb-0.5">Your limits:</div>
              {profile.limits}
            </div>
          </div>
        )}

        <div className="space-y-3 pn-card p-4">
          <div>
            <div className="eyebrow mb-1.5">Energy (1–10)</div>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setEnergy(n)}
                  className={`w-9 h-9 rounded-full font-mono text-[12px] tabular-nums transition ${energy === n ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow mb-1.5">Any soreness or limits today? (optional)</div>
            <input
              type="text"
              value={soreness}
              onChange={(e) => setSoreness(e.target.value)}
              placeholder="e.g. left shoulder tight"
              className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] italic"
            />
          </div>
        </div>

        <button
          onClick={start}
          className="w-full px-3 py-3 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[15px] flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4" /> Start session
        </button>
      </div>
    );
  }

  // === Exercise loop ===
  if (phase === 'exercise') {
    const ex = log[exIndex];
    const draftEx = draft.exercises[exIndex];
    const target = draftEx.target;
    const isHold = draftEx.measure === 'hold_seconds';
    return (
      <div className="space-y-5 max-w-xl">
        <header className="grid grid-cols-[1fr_100px] sm:grid-cols-[1fr_140px] gap-3 sm:gap-4 items-start">
          <div className="min-w-0">
            <div className="eyebrow">{patternLabel(ex.pattern)} · {ex.level}</div>
            <h1 className="font-display italic text-[20px] sm:text-[24px] text-ink leading-tight">{ex.name}</h1>
            <div className="text-[12px] italic text-ink-500 mt-1">{draftEx.formCue}</div>
            <div className="font-mono text-[11px] text-ink-300 tabular-nums mt-2">{exIndex + 1} / {log.length}</div>
          </div>
          {(() => {
            const full = getExerciseById(ex.exerciseId) || draftEx;
            return (
              <div className="pn-card p-2" style={{ background: 'rgba(255,255,255,0.5)' }}>
                <ExerciseAnimation animation={getAnimationForExercise(full)} title={full.name} />
              </div>
            );
          })()}
        </header>

        <div className="pn-card p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <div className="font-display italic text-[16px] text-ink">
              Target: {target.sets} × {isHold ? (target.seconds != null ? `${target.seconds}s` : 'max') : (target.reps ?? 'max')} {target.rir != null && `· RIR ${target.rir}`}
            </div>
            {draftEx.note && (
              <div className="text-[11px] italic text-ink-300">{draftEx.note}</div>
            )}
          </div>

          {/* Set logger */}
          <div className="space-y-1.5">
            {ex.sets.map((s, i) => (
              <div key={i} className="flex items-center gap-2 group">
                <div className="w-6 font-mono text-[11px] text-ink-300 tabular-nums">{i + 1}</div>
                {isHold ? (
                  <input
                    type="number" min="0"
                    value={s.seconds ?? ''}
                    onChange={(e) => updateSet(i, { seconds: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
                    placeholder="sec"
                    className="w-20 px-2 py-1 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-[13px] tabular-nums"
                  />
                ) : (
                  <input
                    type="number" min="0"
                    value={s.reps ?? ''}
                    onChange={(e) => updateSet(i, { reps: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
                    placeholder="reps"
                    className="w-20 px-2 py-1 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-[13px] tabular-nums"
                  />
                )}
                <span className="text-[10px] text-ink-300 italic">RIR</span>
                <div className="flex gap-0.5">
                  {RIR_OPTS.map((r) => (
                    <button
                      key={r}
                      onClick={() => updateSet(i, { rir: r })}
                      className={`w-6 h-6 rounded-full font-mono text-[10px] tabular-nums transition ${s.rir === r ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-300 hover:text-ink hover:border-ink'}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => removeSet(i)}
                  className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition ml-1"
                  title="Remove set"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <button
              onClick={addSet}
              className="text-[11px] font-display italic text-ink-300 hover:text-oxblood-500 transition"
            >
              + add a set
            </button>
          </div>

          {/* Rest timer */}
          <div className="pt-3 border-t border-paper-300/60 flex items-center gap-3 flex-wrap">
            <Clock className="w-4 h-4 text-ink-300" />
            <div className="font-mono text-[20px] text-ink tabular-nums">{fmtClock(restSeconds)}</div>
            {!restRunning ? (
              <button
                onClick={() => startRest(REST_DEFAULT)}
                className="px-2 py-1 text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
              >
                <Play className="w-3 h-3" /> start rest
              </button>
            ) : (
              <button
                onClick={stopRest}
                className="px-2 py-1 text-[11px] font-display italic text-ink-300 hover:text-ink flex items-center gap-1"
              >
                <Pause className="w-3 h-3" /> stop
              </button>
            )}
            <div className="flex gap-1 sm:ml-2">
              {[60, 90, 120, 180].map((s) => (
                <button
                  key={s}
                  onClick={() => startRest(s)}
                  className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-ink-300 hover:text-ink border border-paper-400 hover:border-ink rounded-notebook transition"
                >
                  {s}s
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          {exIndex > 0 && (
            <button
              onClick={back}
              className="px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook font-display italic text-[13px] transition flex items-center gap-1"
            >
              <ChevronLeft className="w-3 h-3" /> previous
            </button>
          )}
          <button
            onClick={next}
            className="flex-1 px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
          >
            {exIndex < log.length - 1 ? <>Next exercise <ArrowRight className="w-3.5 h-3.5" /></> : <>Finish <Check className="w-3.5 h-3.5" /></>}
          </button>
        </div>
      </div>
    );
  }

  // === Summary ===
  const volume = computeSessionVolume({ exercises: log });
  const totalSets = log.reduce((sum, ex) => sum + ex.sets.filter((s) => s.reps != null || s.seconds != null).length, 0);
  const totalReps = Object.values(volume).reduce((sum, v) => sum + v.reps, 0);
  const totalSecs = Object.values(volume).reduce((sum, v) => sum + v.seconds, 0);

  return (
    <div className="space-y-5 max-w-xl">
      <header>
        <div className="eyebrow flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> session complete</div>
        <h1 className="font-display italic text-[28px] text-ink leading-tight">{draft.dayLabel}</h1>
      </header>

      <div className="pn-card p-4">
        <div className="grid grid-cols-3 gap-3 font-mono text-[11px] text-ink-300 tabular-nums">
          <div>
            <div className="text-ink text-[20px]">{totalSets}</div>
            <div>sets</div>
          </div>
          <div>
            <div className="text-ink text-[20px]">{totalReps}</div>
            <div>reps</div>
          </div>
          {totalSecs > 0 && (
            <div>
              <div className="text-ink text-[20px]">{totalSecs}s</div>
              <div>holds</div>
            </div>
          )}
        </div>
      </div>

      {/* Volume per pattern. Empty sessions render an empty-state hint instead
          of dangling separators or "0 sets" rows. */}
      <div>
        <div className="eyebrow mb-2">Volume by pattern</div>
        {Object.keys(volume).length === 0 ? (
          <p className="font-body italic text-[12px] text-ink-300">
            No sets logged yet — you clicked through without entering numbers. The session still saves.
          </p>
        ) : (
          <div className="space-y-1 text-[13px]">
            {Object.entries(volume).map(([pid, v]) => {
              const parts = [`${v.sets} sets`];
              if (v.reps > 0) parts.push(`${v.reps} reps`);
              if (v.seconds > 0) parts.push(`${v.seconds}s holds`);
              return (
                <div key={pid} className="flex items-center gap-3">
                  <span className="text-ink flex-1">{patternLabel(pid)}</span>
                  <span className="font-mono text-ink-500 tabular-nums">{parts.join(' · ')}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pn-card p-4">
        <div className="eyebrow mb-1.5">How hard did that feel? (1–10)</div>
        <div className="flex gap-1 flex-wrap">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setDifficulty(n)}
              className={`w-9 h-9 rounded-full font-mono text-[12px] tabular-nums transition ${difficulty === n ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={save}
          className="flex-1 px-3 py-3 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[15px] flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" /> Save session (+15 credits)
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-3 text-ink-300 hover:text-ink text-sm font-display italic"
        >
          Discard
        </button>
      </div>
    </div>
  );
}
