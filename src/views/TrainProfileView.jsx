import { useState } from 'react';
import { Save, X, Sparkles } from 'lucide-react';
import { PATTERNS, EQUIPMENT, ROUTINE_OPTIONS, LEVEL_NAMES, levelsForPattern, defaultStateForLevel } from '../lib/calisthenics';

const LEVEL_OPTS = ['beginner', 'intermediate', 'advanced'];
const DAYS_OPTS = [3, 4, 5, 6];
const LOCATION_OPTS = [
  { value: 'home',     label: 'Home (no equipment)' },
  { value: 'park_gym', label: 'Calisthenics park' },
  { value: 'both',     label: 'Both' },
];
const SESSION_LEN_OPTS = [15, 30, 45, 60];
const GOAL_OPTS = ['fat_loss', 'strength', 'posture', 'focus', 'mobility'];

const DEFAULT_PROFILE = {
  level: 'beginner',
  daysPerWeek: 3,
  location: 'park_gym',
  equipment: ['pull_up_bar', 'parallel_bars', 'low_bar'],
  sessionLengthMinutes: 30,
  goals: ['strength', 'posture'],
  limits: '',
  routineKey: 'beginner-3d',
  onboardingState: 'pending',
  onboardingStartedAt: null,
};

/**
 * Editor for the trainer profile + (optionally) the per-pattern progression
 * state. Shown on first visit (as part of onboarding) and any time the user
 * opens "Edit profile" from the Train dashboard.
 */
export default function TrainProfileView({ profile, state, onSave, onCancel, onSkipOnboarding }) {
  const initial = profile ? { ...DEFAULT_PROFILE, ...profile } : DEFAULT_PROFILE;
  const [draft, setDraft] = useState(initial);
  const [showLevels, setShowLevels] = useState(false);
  const [levels, setLevels] = useState(() => {
    // Seed from state if present; else from profile.level defaults.
    if (state && Object.keys(state).length > 0) {
      const out = {};
      for (const p of PATTERNS) {
        out[p.id] = state[p.id]?.level || 'L1';
      }
      return out;
    }
    const seed = defaultStateForLevel(initial.level);
    const out = {};
    for (const p of PATTERNS) out[p.id] = seed[p.id].level;
    return out;
  });

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const toggleEquipment = (id) => {
    set({
      equipment: draft.equipment.includes(id)
        ? draft.equipment.filter((e) => e !== id)
        : [...draft.equipment, id],
    });
  };
  const toggleGoal = (g) => {
    set({
      goals: draft.goals.includes(g)
        ? draft.goals.filter((x) => x !== g)
        : [...draft.goals, g],
    });
  };

  const save = () => {
    // Build progression state from per-pattern selections.
    const nextState = {};
    for (const p of PATTERNS) {
      const lvl = levels[p.id] || 'L1';
      nextState[p.id] = { level: lvl, sinceSessions: 0, lastProgressedAt: null };
    }
    onSave(draft, nextState);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[26px] text-ink">Trainer profile</h1>
        {onCancel && (
          <button onClick={onCancel} className="font-display italic text-[12px] text-ink-300 hover:text-ink">cancel</button>
        )}
      </header>

      {/* === Level === */}
      <section className="space-y-2">
        <div className="eyebrow">Experience level</div>
        <div className="flex gap-2 flex-wrap">
          {LEVEL_OPTS.map((opt) => (
            <button
              key={opt}
              onClick={() => set({ level: opt })}
              className={`px-3 py-1.5 rounded-notebook text-[13px] font-display italic transition ${draft.level === opt ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
            >
              {opt}
            </button>
          ))}
        </div>
      </section>

      {/* === Frequency === */}
      <section className="space-y-2">
        <div className="eyebrow">Days per week</div>
        <div className="flex gap-2 flex-wrap">
          {DAYS_OPTS.map((d) => (
            <button
              key={d}
              onClick={() => set({ daysPerWeek: d })}
              className={`w-10 h-10 rounded-full font-mono text-[14px] tabular-nums transition ${draft.daysPerWeek === d ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </section>

      {/* === Location === */}
      <section className="space-y-2">
        <div className="eyebrow">Where you train</div>
        <div className="flex gap-2 flex-wrap">
          {LOCATION_OPTS.map((l) => (
            <button
              key={l.value}
              onClick={() => set({ location: l.value })}
              className={`px-3 py-1.5 rounded-notebook text-[13px] font-display italic transition ${draft.location === l.value ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* === Equipment === */}
      <section className="space-y-2">
        <div className="eyebrow">Equipment you have access to</div>
        <div className="flex gap-2 flex-wrap">
          {EQUIPMENT.map((eq) => {
            const on = draft.equipment.includes(eq.id);
            return (
              <button
                key={eq.id}
                onClick={() => toggleEquipment(eq.id)}
                className={`px-3 py-1.5 rounded-notebook text-[13px] font-display italic transition ${on ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
              >
                {eq.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* === Session length === */}
      <section className="space-y-2">
        <div className="eyebrow">Session length</div>
        <div className="flex gap-2 flex-wrap">
          {SESSION_LEN_OPTS.map((m) => (
            <button
              key={m}
              onClick={() => set({ sessionLengthMinutes: m })}
              className={`px-3 py-1.5 rounded-notebook text-[12px] font-mono tabular-nums transition ${draft.sessionLengthMinutes === m ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
            >
              {m}m
            </button>
          ))}
        </div>
      </section>

      {/* === Goals === */}
      <section className="space-y-2">
        <div className="eyebrow">Goals</div>
        <div className="flex gap-2 flex-wrap">
          {GOAL_OPTS.map((g) => {
            const on = draft.goals.includes(g);
            return (
              <button
                key={g}
                onClick={() => toggleGoal(g)}
                className={`px-3 py-1.5 rounded-notebook text-[13px] font-display italic transition ${on ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
              >
                {g.replace('_', ' ')}
              </button>
            );
          })}
        </div>
      </section>

      {/* === Routine === */}
      <section className="space-y-2">
        <div className="eyebrow">Routine template</div>
        <div className="space-y-1.5">
          {ROUTINE_OPTIONS.map((r) => {
            const on = draft.routineKey === r.value;
            return (
              <button
                key={r.value}
                onClick={() => set({ routineKey: r.value })}
                className={`w-full text-left p-3 border rounded-notebook transition ${on ? 'border-oxblood-500 bg-oxblood-50' : 'border-paper-400 hover:border-ink'}`}
              >
                <div className="font-display italic text-[14px] text-ink">{r.label}</div>
                <div className="text-[12px] text-ink-500 italic mt-0.5">{r.description}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* === Limits === */}
      <section className="space-y-2">
        <div className="eyebrow">Injuries or limits (optional)</div>
        <textarea
          value={draft.limits}
          onChange={(e) => set({ limits: e.target.value })}
          rows={2}
          placeholder="e.g. left shoulder — no overhead pressing for 4 weeks"
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] font-body italic resize-none"
        />
      </section>

      {/* === Starting levels (skip-onboarding form) === */}
      <section className="space-y-2">
        <button onClick={() => setShowLevels((v) => !v)} className="eyebrow flex items-center gap-1 hover:text-ink transition">
          {showLevels ? '▾' : '▸'} I already know my levels (skip the 14-day onboarding)
        </button>
        {showLevels && (
          <div className="pn-card p-4 space-y-2">
            <p className="text-[11px] italic text-ink-300 mb-2">
              Pick the variation you can currently do for 8 reps with 2 in reserve. The trainer will use these as your starting points.
            </p>
            {PATTERNS.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className="w-32 font-display italic text-[13px] text-ink">{p.label}</div>
                <select
                  value={levels[p.id] || 'L1'}
                  onChange={(e) => setLevels((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  className="flex-1 px-2 py-1 text-[12px] font-mono bg-transparent border border-paper-400 rounded-notebook outline-none text-ink"
                >
                  {levelsForPattern(p.id).map((l) => (
                    <option key={l} value={l}>{l} · {LEVEL_NAMES[l]}</option>
                  ))}
                </select>
              </div>
            ))}
            {onSkipOnboarding && (
              <button
                onClick={() => onSkipOnboarding(draft, (() => {
                  const out = {};
                  for (const p of PATTERNS) out[p.id] = { level: levels[p.id] || 'L1', sinceSessions: 0, lastProgressedAt: null };
                  return out;
                })())}
                className="mt-2 px-3 py-1.5 text-[12px] font-display italic text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> save profile + skip onboarding
              </button>
            )}
          </div>
        )}
      </section>

      <div className="flex gap-2 pt-2 border-t border-paper-300/60">
        <button
          onClick={save}
          className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
        >
          <Save className="w-3.5 h-3.5" /> Save profile
        </button>
        {onCancel && (
          <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        )}
      </div>
    </div>
  );
}
