import { useState } from 'react';
import {
  Repeat, Plus, Target, Flame, Check, Edit2, Sun, Trash2, X, Clock, Calendar, ListChecks, GripVertical,
} from 'lucide-react';
import {
  todayKey, getLastNDays, getStreak, getLastNCount, isCompletionDone, isHabitActiveOnDate, getHabitSubProgress,
} from '../lib/helpers';

// Days of the week. JS `getDay()` returns 0..6 starting Sunday — we keep the
// same order here so the chip array index === the integer in habit.daysOfWeek.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function uid() {
  return 'ss-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Sub-steps editor: a tiny list of named checklist items. Used inside
// HabitEditor. Add by typing + Enter, remove via X, no manual reorder for now.
function SubStepsEditor({ steps, onChange }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const name = draft.trim();
    if (!name) return;
    onChange([...(steps || []), { id: uid(), name }]);
    setDraft('');
  };
  const remove = (id) => onChange((steps || []).filter((s) => s.id !== id));
  return (
    <div className="space-y-1.5">
      {(steps || []).map((s) => (
        <div key={s.id} className="flex items-center gap-2 group">
          <GripVertical className="w-3 h-3 text-ink-300 flex-shrink-0" />
          <span className="text-[13px] text-ink flex-1">{s.name}</span>
          <button onClick={() => remove(s.id)} className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition">
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}
      <div className="flex gap-2 mt-1">
        <input
          type="text" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder="add a step (e.g. brush teeth)…"
          className="flex-1 px-2 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[12px] font-body italic"
        />
        <button onClick={add} disabled={!draft.trim()}
          className="px-2 py-1.5 text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600 disabled:text-ink-300 transition flex items-center gap-1">
          <Plus className="w-3 h-3" /> add
        </button>
      </div>
    </div>
  );
}

function HabitEditor({ habit, timeBlocks = [], onSave, onCancel, onDelete }) {
  const [name, setName] = useState(habit.name);
  const [purpose, setPurpose] = useState(habit.purpose || '');
  const [blockId, setBlockId] = useState(habit.blockId || '');
  const [daysOfWeek, setDaysOfWeek] = useState(habit.daysOfWeek || null);
  const [subSteps, setSubSteps] = useState(habit.subSteps || []);

  // null = every day; otherwise an array of 0..6 day indices.
  const dowActive = (d) => daysOfWeek === null || daysOfWeek.includes(d);
  const toggleDow = (d) => {
    if (daysOfWeek === null) {
      // Switching from "every day" → start a list with every day EXCEPT the one clicked.
      setDaysOfWeek(DAYS.map((_, i) => i).filter((i) => i !== d));
      return;
    }
    let next;
    if (daysOfWeek.includes(d)) next = daysOfWeek.filter((x) => x !== d);
    else next = [...daysOfWeek, d].sort();
    if (next.length === 7) setDaysOfWeek(null);
    else setDaysOfWeek(next);
  };
  const dowSummary = daysOfWeek === null
    ? 'Every day'
    : daysOfWeek.length === 0
      ? '⚠ no days selected'
      : daysOfWeek.map((i) => DAYS[i]).join(', ');

  return (
    <div className="pn-card p-4 space-y-3">
      <input
        type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)}
        placeholder="Habit name"
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[16px]"
      />
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Target className="w-3 h-3" /> Why this matters to me
        </label>
        <textarea
          placeholder="Future-you will read this when motivation runs low."
          value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2}
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] font-body italic resize-none leading-relaxed"
        />
      </div>

      {/* Schedule — when of the day does this happen */}
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Clock className="w-3 h-3" /> When in the day
        </label>
        <select
          value={blockId}
          onChange={(e) => setBlockId(e.target.value)}
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-[13px]"
        >
          <option value="">Anytime (no specific block)</option>
          {timeBlocks.map((b) => (
            <option key={b.id} value={b.id}>{b.label} ({b.start}–{b.end})</option>
          ))}
        </select>
        <div className="text-[11px] text-ink-300 italic mt-1">
          Habits with a block show up inside that block on the Do view, next to your tasks.
        </div>
      </div>

      {/* Days of week */}
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Calendar className="w-3 h-3" /> Days of the week
        </label>
        <div className="flex gap-1.5 flex-wrap">
          {DAYS.map((d, i) => {
            const active = dowActive(i);
            return (
              <button
                key={d}
                onClick={() => toggleDow(i)}
                className={`w-9 h-9 rounded-full text-[11px] font-display italic transition ${
                  active
                    ? 'bg-oxblood-500 text-paper'
                    : 'border border-paper-400 text-ink-300 hover:text-ink hover:border-ink'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-ink-300 italic mt-1.5">{dowSummary}</div>
      </div>

      {/* Sub-steps (optional checklist for routines like "Morning routine") */}
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <ListChecks className="w-3 h-3" /> Sub-steps (optional)
        </label>
        <SubStepsEditor steps={subSteps} onChange={setSubSteps} />
        <div className="text-[11px] text-ink-300 italic mt-2">
          Turn a habit into a routine by listing its steps. The whole habit ticks done when every step is checked.
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          onClick={() => {
            if (!name.trim()) return;
            onSave({
              name: name.trim(),
              purpose: purpose.trim(),
              blockId: blockId || null,
              daysOfWeek,
              subSteps: subSteps.length ? subSteps : null,
            });
          }}
          className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]"
        >Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
        )}
      </div>
    </div>
  );
}

export default function HabitsView({ habits, addHabit, updateHabit, toggleHabit, toggleHabitSubStep, deleteHabit, addHabitAsTask, timeBlocks = [], tasks }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [expandedSubsId, setExpandedSubsId] = useState(null); // habit id whose sub-steps are visible inline

  const today = todayKey();
  const last30 = getLastNDays(30);
  const todayDate = new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <Repeat className="w-5 h-5 text-oxblood-500" /> Habits
        </h1>
        {!showAdd && habits.length < 12 && (
          <button onClick={() => setShowAdd(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add a habit
          </button>
        )}
      </div>

      {showAdd && (
        <HabitEditor
          habit={{ name: '', purpose: '', blockId: null, daysOfWeek: null, subSteps: [] }}
          timeBlocks={timeBlocks}
          onSave={(payload) => {
            addHabit(payload.name, payload);
            setShowAdd(false);
          }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {habits.length === 0 && !showAdd ? (
        <div className="pn-card px-6 py-8 text-center">
          <Repeat className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[15px] text-ink mt-2">No habits yet.</p>
          <p className="text-[12px] text-ink-300 mt-1 italic">Start with 1 or 2. Smaller is better.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {habits.map((h) => {
            if (editingHabitId === h.id) {
              return (
                <HabitEditor key={h.id} habit={h} timeBlocks={timeBlocks}
                  onSave={(payload) => { updateHabit(h.id, payload); setEditingHabitId(null); }}
                  onCancel={() => setEditingHabitId(null)}
                  onDelete={() => { if (confirm(`Delete "${h.name}"?`)) { deleteHabit(h.id); setEditingHabitId(null); } }} />
              );
            }
            const streak = getStreak(h.completions || {});
            const last7 = getLastNCount(h.completions || {}, 7);
            const doneToday = isCompletionDone(h.completions?.[today]);
            const sub = getHabitSubProgress(h, today);
            const block = h.blockId && timeBlocks.find((b) => b.id === h.blockId);
            const activeToday = isHabitActiveOnDate(h, todayDate);
            const inTodayTasks = tasks.find((t) => t.fromHabitId === h.id && t.status === 'today');
            const expanded = expandedSubsId === h.id;
            const hasSubs = sub.total > 0;
            return (
              <div key={h.id} className="group py-4 border-b border-paper-400">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleHabit(h.id, today)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition ${doneToday ? 'bg-oxblood-500 text-paper' : 'border border-ink-500 text-ink-500 hover:border-oxblood-500'}`}
                    style={doneToday ? { boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)' } : {}}
                    title={hasSubs ? (doneToday ? 'Untick (keeps steps)' : 'Tick all steps') : (doneToday ? 'Mark not done' : 'Mark done')}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="font-display italic text-[17px] text-ink truncate flex items-center gap-2">
                      <span className="truncate">{h.name}</span>
                      {hasSubs && (
                        <button
                          onClick={() => setExpandedSubsId(expanded ? null : h.id)}
                          className="font-mono text-[10px] text-ink-300 hover:text-oxblood-500 transition tabular-nums not-italic"
                          title="Show sub-steps"
                        >
                          {sub.done}/{sub.total}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-ink-500 mt-0.5 flex-wrap">
                      {streak > 0 && (
                        <span className="flex items-center gap-1 text-oxblood-500 font-medium">
                          <Flame className="w-3 h-3" /> <span className="font-mono tabular-nums">{streak}d</span>
                        </span>
                      )}
                      <span className="font-mono tabular-nums">{last7}/7 last week</span>
                      {block && (
                        <span className="flex items-center gap-1 text-ink-300 font-display italic">
                          <Clock className="w-3 h-3" /> {block.label}
                        </span>
                      )}
                      {!activeToday && (
                        <span className="font-display italic text-ink-300">not scheduled today</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!doneToday && !inTodayTasks && (
                      <button onClick={() => addHabitAsTask(h)} title="Add to today" className="p-1.5 text-ink-300 hover:text-oxblood-500 transition"><Sun className="w-3.5 h-3.5" /></button>
                    )}
                    <button onClick={() => setEditingHabitId(h.id)} className="p-1.5 text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {hasSubs && expanded && (
                  <div className="mt-2 ml-11 space-y-1">
                    {h.subSteps.map((s) => {
                      const stepDone = !!(h.completions?.[today] && h.completions[today] !== true && h.completions[today].subSteps?.[s.id]) || doneToday;
                      return (
                        <button key={s.id}
                          onClick={() => toggleHabitSubStep(h.id, s.id, today)}
                          className="flex items-center gap-2 group/sub w-full text-left py-0.5"
                        >
                          <span className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition ${stepDone ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 text-transparent group-hover/sub:border-oxblood-500'}`}>
                            <Check className="w-2.5 h-2.5" />
                          </span>
                          <span className={`text-[13px] ${stepDone ? 'text-ink-300 line-through' : 'text-ink'}`}>{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {h.purpose && (
                  <div className="mt-2 ml-11 text-[12px] font-body italic text-ink-500 flex items-start gap-1.5">
                    <Target className="w-3 h-3 mt-0.5 flex-shrink-0 text-ink-300" />
                    <span>{h.purpose}</span>
                  </div>
                )}
                {inTodayTasks && (
                  <div className="mt-2 ml-11 font-display italic text-[11px] text-oxblood-500">in today's entries</div>
                )}
                <div className="flex gap-0.5 mt-3 ml-11">
                  {last30.map((d) => {
                    const dDone = isCompletionDone(h.completions?.[d]);
                    return (
                      <button
                        key={d} onClick={() => toggleHabit(h.id, d)} title={d}
                        className={`flex-1 h-4 transition ${dDone ? 'bg-oxblood-400 hover:bg-oxblood-500' : 'bg-paper-300 hover:bg-paper-400'} ${d === today ? 'ring-1 ring-oxblood-500' : ''}`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {habits.length >= 12 && (
        <div className="text-center font-display italic text-[12px] text-ink-300">
          12 habits is a lot. Edit or delete one before adding another.
        </div>
      )}
    </div>
  );
}
