import { useState } from 'react';
import { Repeat, Plus, Target, Flame, Check, Edit2, Sun, Trash2 } from 'lucide-react';
import { todayKey, getLastNDays, getStreak, getLastNCount } from '../lib/helpers';

function HabitEditor({ habit, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(habit.name);
  const [purpose, setPurpose] = useState(habit.purpose || '');
  return (
    <div className="pn-card p-4 space-y-3">
      <input
        type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)}
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink font-display italic text-[16px]"
      />
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Target className="w-3 h-3" /> Why this matters to me
        </label>
        <textarea
          placeholder="Future-you will read this when motivation runs low."
          value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={3}
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] font-body italic resize-none leading-relaxed"
        />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={() => { if (name.trim()) onSave({ name: name.trim(), purpose: purpose.trim() }); }} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

export default function HabitsView({ habits, addHabit, updateHabit, toggleHabit, deleteHabit, addHabitAsTask, tasks }) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [editingHabitId, setEditingHabitId] = useState(null);

  const handleAdd = () => {
    if (!name.trim()) return;
    addHabit(name, purpose);
    setName(''); setPurpose('');
    setShowAdd(false);
  };

  const today = todayKey();
  const last30 = getLastNDays(30);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <Repeat className="w-5 h-5 text-oxblood-500" /> Habits
        </h1>
        {!showAdd && habits.length < 8 && (
          <button onClick={() => setShowAdd(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add a habit
          </button>
        )}
      </div>

      {showAdd && (
        <div className="pn-card p-4 space-y-3">
          <input
            type="text" autoFocus placeholder="Habit name (e.g. 10 min walk)"
            value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[16px]"
          />
          <div>
            <label className="eyebrow flex items-center gap-1 mb-1.5">
              <Target className="w-3 h-3" /> Why this matters to me
            </label>
            <textarea
              placeholder="The purpose behind this habit. Future-you will read this when motivation runs low."
              value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2}
              className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] font-body italic resize-none"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Add habit</button>
            <button onClick={() => { setShowAdd(false); setName(''); setPurpose(''); }} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
          </div>
        </div>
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
                <HabitEditor key={h.id} habit={h}
                  onSave={(patch) => { updateHabit(h.id, patch); setEditingHabitId(null); }}
                  onCancel={() => setEditingHabitId(null)}
                  onDelete={() => { if (confirm(`Delete "${h.name}"?`)) { deleteHabit(h.id); setEditingHabitId(null); } }} />
              );
            }
            const streak = getStreak(h.completions);
            const last7 = getLastNCount(h.completions, 7);
            const doneToday = !!h.completions[today];
            const inTodayTasks = tasks.find((t) => t.fromHabitId === h.id && t.status === 'today');
            return (
              <div key={h.id} className="group py-4 border-b border-paper-400">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleHabit(h.id, today)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition ${doneToday ? 'bg-oxblood-500 text-paper' : 'border border-ink-500 text-ink-500 hover:border-oxblood-500'}`}
                    style={doneToday ? { boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)' } : {}}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="font-display italic text-[17px] text-ink truncate">{h.name}</div>
                    <div className="flex items-center gap-3 text-[11px] text-ink-500 mt-0.5">
                      {streak > 0 && (
                        <span className="flex items-center gap-1 text-oxblood-500 font-medium">
                          <Flame className="w-3 h-3" /> <span className="font-mono tabular-nums">{streak}d</span>
                        </span>
                      )}
                      <span className="font-mono tabular-nums">{last7}/7 last week</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!doneToday && !inTodayTasks && (
                      <button onClick={() => addHabitAsTask(h)} title="Add to today" className="p-1.5 text-ink-300 hover:text-oxblood-500 transition"><Sun className="w-3.5 h-3.5" /></button>
                    )}
                    <button onClick={() => setEditingHabitId(h.id)} className="p-1.5 text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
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
                  {last30.map((d) => (
                    <button
                      key={d} onClick={() => toggleHabit(h.id, d)} title={d}
                      className={`flex-1 h-4 transition ${h.completions[d] ? 'bg-oxblood-400 hover:bg-oxblood-500' : 'bg-paper-300 hover:bg-paper-400'} ${d === today ? 'ring-1 ring-oxblood-500' : ''}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {habits.length >= 8 && (
        <div className="text-center font-display italic text-[12px] text-ink-300">
          8 habits max. Master these before adding more.
        </div>
      )}
    </div>
  );
}
