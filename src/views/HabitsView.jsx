import { useState } from 'react';
import { Repeat, Plus, Target, Flame, Check, Edit2, Sun, Trash2 } from 'lucide-react';
import { todayKey, getLastNDays, getStreak, getLastNCount } from '../lib/helpers';

function HabitEditor({ habit, onSave, onCancel, onDelete }) {
  const [name, setName] = useState(habit.name);
  const [purpose, setPurpose] = useState(habit.purpose || '');
  return (
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4 space-y-2">
      <input type="text" autoFocus value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm font-medium" />
      <div>
        <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold flex items-center gap-1 mb-1.5">
          <Target className="w-3 h-3" /> Why this matters to me
        </label>
        <textarea placeholder="Future-you will read this when motivation runs low." value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={3} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none" />
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={() => { if (name.trim()) onSave({ name: name.trim(), purpose: purpose.trim() }); }} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm"><Trash2 className="w-4 h-4" /></button>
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
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <Repeat className="w-4 h-4" /> Habits
        </h2>
        {!showAdd && habits.length < 8 && (
          <button onClick={() => setShowAdd(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
            <Plus className="w-4 h-4" /> Add
          </button>
        )}
      </div>

      {showAdd && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-2">
          <input type="text" autoFocus placeholder="Habit name (e.g. 10 min walk)" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm" />
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold flex items-center gap-1 mb-1.5">
              <Target className="w-3 h-3" /> Why this matters to me
            </label>
            <textarea placeholder="The purpose behind this habit. Future-you will read this when motivation runs low." value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none" />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleAdd} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Add habit</button>
            <button onClick={() => { setShowAdd(false); setName(''); setPurpose(''); }} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
          </div>
        </div>
      )}

      {habits.length === 0 && !showAdd ? (
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <Repeat className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-500 text-sm mt-2">No habits yet.</p>
          <p className="text-stone-400 text-xs mt-1">Start with 1 or 2. Smaller is better.</p>
        </div>
      ) : (
        <div className="space-y-3">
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
              <div key={h.id} className="bg-white rounded-2xl border border-stone-200 p-4 group">
                <div className="flex items-center gap-3">
                  <button onClick={() => toggleHabit(h.id, today)} className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition ${doneToday ? 'bg-emerald-500 text-white shadow-sm' : 'bg-stone-100 hover:bg-stone-200 text-stone-400'}`}>
                    <Check className="w-5 h-5" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-stone-800 truncate">{h.name}</div>
                    <div className="flex items-center gap-3 text-xs text-stone-500 mt-0.5">
                      {streak > 0 && <span className="flex items-center gap-1 text-orange-600 font-medium"><Flame className="w-3 h-3" /> {streak}d</span>}
                      <span>{last7}/7 last week</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!doneToday && !inTodayTasks && (
                      <button onClick={() => addHabitAsTask(h)} title="Add to today" className="p-1.5 hover:bg-orange-50 rounded-lg text-stone-400 hover:text-orange-600 transition"><Sun className="w-3.5 h-3.5" /></button>
                    )}
                    <button onClick={() => setEditingHabitId(h.id)} title="Edit" className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                {h.purpose && (
                  <div className="mt-2 ml-13 pl-1 text-xs text-stone-500 italic flex items-start gap-1.5">
                    <Target className="w-3 h-3 mt-0.5 flex-shrink-0 text-stone-400" />
                    <span>{h.purpose}</span>
                  </div>
                )}
                {inTodayTasks && <div className="mt-2 text-[10px] text-orange-600 font-medium uppercase tracking-wider">In today's tasks</div>}
                <div className="flex gap-0.5 mt-3">
                  {last30.map((d) => (
                    <button key={d} onClick={() => toggleHabit(h.id, d)} title={d} className={`flex-1 h-5 rounded-sm transition ${h.completions[d] ? 'bg-emerald-400 hover:bg-emerald-500' : 'bg-stone-100 hover:bg-stone-200'} ${d === today ? 'ring-2 ring-orange-300' : ''}`} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {habits.length >= 8 && <div className="text-center text-xs text-stone-400">8 habits max. Master these before adding more.</div>}
    </div>
  );
}
