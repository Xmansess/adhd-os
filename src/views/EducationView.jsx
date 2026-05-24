import { useState } from 'react';
import { GraduationCap, Plus, Target, Trash2, Edit2, Check, ChevronLeft, ChevronRight } from 'lucide-react';

function GoalEditor({ goal, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(goal.title);
  const [why, setWhy] = useState(goal.why || '');

  const save = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), why: why.trim() });
  };

  return (
    <div className="pn-card p-4 space-y-3">
      <input
        type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
        placeholder="What's the goal? (e.g. Apply to MIT, Land a job at Stripe)"
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[18px]"
      />
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Target className="w-3 h-3" /> Why I need this
        </label>
        <textarea
          value={why} onChange={(e) => setWhy(e.target.value)} rows={4}
          placeholder="The full motivation. What changes in your life when this happens. Future-you reads this when it gets hard."
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[14px] font-body italic resize-none leading-relaxed"
        />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        {onDelete && <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>}
      </div>
    </div>
  );
}

function SubgoalEditor({ subgoal, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(subgoal.title);
  const [dueDate, setDueDate] = useState(subgoal.dueDate || '');
  return (
    <div className="pn-card p-3 space-y-2">
      <input
        type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
        placeholder="Sub-goal / what to learn / step"
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[14px]"
      />
      <input
        type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-sm text-ink"
      />
      <div className="flex gap-2">
        <button onClick={() => { if (title.trim()) onSave({ title: title.trim(), dueDate: dueDate || null }); }} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[13px]">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        {onDelete && <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>}
      </div>
    </div>
  );
}

function GoalDetail({ goal, onBack, updateGoal, deleteGoal, addSubgoal, updateSubgoal, deleteSubgoal, toggleSubgoalToday }) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [addingSub, setAddingSub] = useState(false);
  const [editingSubId, setEditingSubId] = useState(null);

  const subgoals = goal.subgoals || [];
  const completed = subgoals.filter((s) => s.status === 'done').length;
  const total = subgoals.length;
  const pct = total > 0 ? completed / total : 0;

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="text-ink-500 hover:text-ink flex items-center gap-1 font-display italic text-[13px]">
        <ChevronLeft className="w-3.5 h-3.5" /> back to education
      </button>

      {editingGoal ? (
        <GoalEditor
          goal={goal}
          onSave={(patch) => { updateGoal(goal.id, patch); setEditingGoal(false); }}
          onCancel={() => setEditingGoal(false)}
          onDelete={() => { if (confirm(`Delete "${goal.title}"?`)) { deleteGoal(goal.id); } }}
        />
      ) : (
        <div className="group">
          <div className="flex items-start gap-3">
            <GraduationCap className="w-6 h-6 text-oxblood-500 flex-shrink-0 mt-1" />
            <div className="flex-1 min-w-0">
              <h1 className="font-display italic text-[30px] text-ink leading-tight">{goal.title}</h1>
              {total > 0 && (
                <div className="font-mono text-[12px] text-ink-300 mt-2 tabular-nums">
                  {completed} of {total} steps · {Math.round(pct * 100)}% there
                </div>
              )}
            </div>
            <button onClick={() => setEditingGoal(true)} className="p-1.5 text-ink-300 hover:text-ink transition opacity-0 group-hover:opacity-100">
              <Edit2 className="w-4 h-4" />
            </button>
          </div>
          {total > 0 && (
            <div className="mt-3 h-px bg-paper-400 relative overflow-hidden">
              <div className="absolute top-0 left-0 h-px bg-oxblood-500" style={{ width: `${pct * 100}%` }} />
            </div>
          )}
          {goal.why && (
            <div className="mt-5 pn-card p-4">
              <div className="eyebrow flex items-center gap-1 mb-2">
                <Target className="w-3 h-3" /> Why I need this
              </div>
              <div className="text-[15px] text-ink leading-relaxed font-body italic whitespace-pre-wrap">{goal.why}</div>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display italic text-[22px] text-ink">Roadmap</h2>
          {!addingSub && (
            <button onClick={() => setAddingSub(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add a step
            </button>
          )}
        </div>

        {addingSub && (
          <div className="mb-2">
            <SubgoalEditor
              subgoal={{ title: '', dueDate: '' }}
              onSave={(patch) => { addSubgoal(goal.id, patch); setAddingSub(false); }}
              onCancel={() => setAddingSub(false)}
            />
          </div>
        )}

        {subgoals.length === 0 && !addingSub ? (
          <div className="pn-card px-6 py-6 text-center">
            <p className="font-body italic text-[14px] text-ink-500">Break this goal into steps.</p>
            <p className="text-[12px] text-ink-300 mt-1 italic">What do you actually need to learn, do, or apply for? Each step you add can show up in Today.</p>
          </div>
        ) : (
          <ol className="pl-2">
            {subgoals.map((s, i) => {
              if (editingSubId === s.id) {
                return (
                  <SubgoalEditor key={s.id} subgoal={s}
                    onSave={(patch) => { updateSubgoal(goal.id, s.id, patch); setEditingSubId(null); }}
                    onCancel={() => setEditingSubId(null)}
                    onDelete={() => { if (confirm(`Delete "${s.title}"?`)) { deleteSubgoal(goal.id, s.id); setEditingSubId(null); } }}
                  />
                );
              }
              const isDone = s.status === 'done';
              const num = String(i + 1).padStart(2, '0');
              return (
                <li key={s.id} className="group flex items-start gap-3 py-3 border-b border-paper-300/60 last:border-b-0">
                  <span className="font-mono text-[11px] text-ink-300 w-6 flex-shrink-0 mt-1 tabular-nums">{num}.</span>
                  <button
                    onClick={() => updateSubgoal(goal.id, s.id, { status: isDone ? 'open' : 'done' })}
                    className={`w-4 h-4 mt-0.5 flex-shrink-0 rounded-[2px] border flex items-center justify-center transition ${isDone ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500'} text-transparent hover:text-paper`}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={`text-[15px] ${isDone ? 'text-ink-300 line-through' : 'text-ink'}`}>{s.title}</div>
                    {s.dueDate && (
                      <div className="font-mono text-[10px] text-ink-300 tracking-[.05em] mt-0.5 tabular-nums">
                        due {new Date(s.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!isDone && (
                      <button onClick={() => toggleSubgoalToday(goal.id, s.id)} title={s.activeForToday ? "Unpin from today" : "Pin to today"} className="p-1 text-ink-300 hover:text-oxblood-500 transition">
                        {s.activeForToday ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      </button>
                    )}
                    <button onClick={() => setEditingSubId(s.id)} className="p-1 text-ink-300 hover:text-ink transition"><Edit2 className="w-3 h-3" /></button>
                  </div>
                  {s.activeForToday && !isDone && (
                    <span className="font-display italic text-[11px] text-oxblood-500">in today</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}

export default function EducationView({ goals, addGoal, updateGoal, deleteGoal, addSubgoal, updateSubgoal, deleteSubgoal, toggleSubgoalToday, openGoalId, setOpenGoalId }) {
  const [showAdd, setShowAdd] = useState(false);

  const openGoal = openGoalId ? goals.find((g) => g.id === openGoalId) : null;

  if (openGoal) {
    return (
      <GoalDetail
        goal={openGoal}
        onBack={() => setOpenGoalId(null)}
        updateGoal={updateGoal}
        deleteGoal={(id) => { deleteGoal(id); setOpenGoalId(null); }}
        addSubgoal={addSubgoal}
        updateSubgoal={updateSubgoal}
        deleteSubgoal={deleteSubgoal}
        toggleSubgoalToday={toggleSubgoalToday}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <GraduationCap className="w-5 h-5 text-oxblood-500" /> What I'm learning toward
        </h1>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> New goal
          </button>
        )}
      </div>

      {showAdd && (
        <GoalEditor
          goal={{ title: '', why: '' }}
          onSave={(patch) => { addGoal(patch); setShowAdd(false); }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {goals.length === 0 && !showAdd ? (
        <div className="pn-card px-6 py-8 text-center">
          <GraduationCap className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[16px] text-ink mt-2">No big goals yet.</p>
          <p className="text-[13px] text-ink-300 mt-1 italic">"Apply to university X." "Get this job." "Learn this skill." Add one and break it down.</p>
        </div>
      ) : (
        <ol className="pl-2">
          {goals.map((g, i) => {
            const subs = g.subgoals || [];
            const done = subs.filter((s) => s.status === 'done').length;
            const total = subs.length;
            const pct = total > 0 ? done / total : 0;
            const num = String(i + 1).padStart(2, '0');
            return (
              <li key={g.id}>
                <button
                  onClick={() => setOpenGoalId(g.id)}
                  className="w-full text-left py-4 border-b border-paper-400 grid grid-cols-[28px_1fr_auto] gap-3 group"
                >
                  <span className="font-display italic font-semibold text-oxblood-500 text-[20px] leading-none">
                    {num}.
                  </span>
                  <div className="min-w-0">
                    <div className="font-display italic text-[20px] text-ink truncate">{g.title}</div>
                    {total > 0 ? (
                      <div className="font-mono text-[11px] text-ink-300 mt-1 tabular-nums">
                        {done} / {total} steps · {Math.round(pct * 100)}%
                      </div>
                    ) : (
                      <div className="text-[12px] text-ink-300 mt-1 italic">no steps yet · click to break it down</div>
                    )}
                    {total > 0 && (
                      <div className="mt-2 h-px bg-paper-400 relative overflow-hidden">
                        <div className="absolute top-0 left-0 h-px bg-oxblood-500" style={{ width: `${pct * 100}%` }} />
                      </div>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-300 group-hover:text-ink self-start mt-2" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
