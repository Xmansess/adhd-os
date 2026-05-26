import { useState, useMemo } from 'react';
import { Library as LibraryIcon, Search, X } from 'lucide-react';
import { EXERCISES, PATTERNS, LEVEL_NAMES, getAnimationForExercise } from '../lib/calisthenics';
import ExerciseAnimation from '../components/ExerciseAnimation';

/**
 * Browsable view of the entire exercise database. Grouped by pattern, sorted
 * by level. Each row shows the form cue + a "Watch demo" button. Useful for
 * learning new variations or remembering form between sessions.
 */
export default function TrainLibraryView({ onBack }) {
  const [search, setSearch] = useState('');
  const [openPattern, setOpenPattern] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXERCISES.filter((e) => {
      if (!q) return true;
      return e.name.toLowerCase().includes(q) || e.formCue.toLowerCase().includes(q);
    });
  }, [search]);

  const byPattern = useMemo(() => {
    const m = new Map();
    for (const p of PATTERNS) m.set(p.id, []);
    for (const ex of filtered) {
      if (!m.has(ex.pattern)) m.set(ex.pattern, []);
      m.get(ex.pattern).push(ex);
    }
    for (const arr of m.values()) {
      arr.sort((a, b) => a.level.localeCompare(b.level));
    }
    return m;
  }, [filtered]);

  return (
    <div className="space-y-5">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <LibraryIcon className="w-5 h-5 text-oxblood-500" /> Exercise library
        </h1>
        {onBack && (
          <button onClick={onBack} className="font-display italic text-[12px] text-ink-300 hover:text-ink">back</button>
        )}
      </header>

      <p className="text-[12px] italic text-ink-500">
        Browse the catalog. Every exercise shows an animated stick-figure demo of the motion next to its name. Form cues live below.
      </p>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-1 top-2.5 w-3.5 h-3.5 text-ink-300" />
        <input
          type="text"
          placeholder="search exercises, e.g. 'pike' or 'pull-up'…"
          value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-7 pb-2 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic text-[14px]"
          style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-1 top-2.5 text-ink-300 hover:text-ink">
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Pattern sections */}
      <div className="space-y-6">
        {PATTERNS.map((p) => {
          const list = byPattern.get(p.id) || [];
          if (list.length === 0) return null;
          const expanded = openPattern === p.id || !!search;
          return (
            <section key={p.id}>
              <button
                onClick={() => setOpenPattern(expanded && !search ? null : p.id)}
                className="w-full flex items-baseline justify-between mb-2"
              >
                <h2 className="font-display italic text-[18px] text-ink">{p.label}</h2>
                <span className="font-mono text-[10px] text-ink-300 tabular-nums">
                  {list.length} levels{!search && (expanded ? ' · hide' : ' · show')}
                </span>
              </button>
              {(expanded || search) && (
                <div className="space-y-3">
                  {list.map((ex) => (
                    <div key={ex.id} className="py-2 border-b border-paper-300/60 grid grid-cols-[100px_1fr] sm:grid-cols-[140px_1fr] gap-3 sm:gap-4 items-start">
                      <div className="pn-card p-2" style={{ background: 'rgba(255,255,255,0.5)' }}>
                        <ExerciseAnimation
                          animation={getAnimationForExercise(ex)}
                          title={ex.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[10px] text-oxblood-400 tabular-nums">{ex.level}</span>
                          <span className="font-display italic text-[16px] text-ink">{ex.name}</span>
                        </div>
                        <div className="text-[12px] italic text-ink-500 mt-1">{ex.formCue}</div>
                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                          {ex.measure === 'hold_seconds' && (
                            <span className="font-mono text-[10px] text-ink-300">
                              hold: {ex.defaultTarget.sets} × {ex.defaultTarget.seconds}s
                            </span>
                          )}
                          {ex.measure !== 'hold_seconds' && ex.defaultTarget?.reps != null && (
                            <span className="font-mono text-[10px] text-ink-300">
                              target: {ex.defaultTarget.sets} × {ex.defaultTarget.reps}
                            </span>
                          )}
                          {ex.equipmentNeeded && ex.equipmentNeeded.length > 0 && (
                            <span className="font-display italic text-[10px] text-ink-300">
                              needs: {ex.equipmentNeeded.join(', ').replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
