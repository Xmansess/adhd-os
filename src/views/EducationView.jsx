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
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4 space-y-2">
      <input
        type="text"
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What's the goal? (e.g. Apply to MIT, Land a job at Stripe)"
        className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm font-medium"
      />
      <div>
        <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold flex items-center gap-1 mb-1.5">
          <Target className="w-3 h-3" /> Why I need this
        </label>
        <textarea
          value={why}
          onChange={(e) => setWhy(e.target.value)}
          rows={4}
          placeholder="The full motivation. What changes in your life when this happens. Future-you reads this when it gets hard."
          className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none"
        />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm"><Trash2 className="w-4 h-4" /></button>
        )}
      </div>
    </div>
  );
}

function SubgoalEditor({ subgoal, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(subgoal.title);
  const [dueDate, setDueDate] = useState(subgoal.dueDate || '');
  return (
    <div className="bg-white rounded-xl border-2 border-orange-200 p-3 space-y-2">
      <input
        type="text"
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Sub-goal / what to learn / step"
        className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm"
      />
      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm"
      />
      <div className="flex gap-2">
        <button
          onClick={() => { if (title.trim()) onSave({ title: title.trim(), dueDate: dueDate || null }); }}
          className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
        >
          Save
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm"><Trash2 className="w-4 h-4" /></button>
        )}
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
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-stone-500 hover:text-stone-700 flex items-center gap-1">
        <ChevronLeft className="w-4 h-4" /> Back to education
      </button>

      {editingGoal ? (
        <GoalEditor
          goal={goal}
          onSave={(patch) => { updateGoal(goal.id, patch); setEditingGoal(false); }}
          onCancel={() => setEditingGoal(false)}
          onDelete={() => { if (confirm(`Delete "${goal.title}"?`)) { deleteGoal(goal.id); } }}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 group">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xl font-semibold text-stone-800">{goal.title}</div>
              {total > 0 && (
                <div className="text-xs text-stone-500 tabular-nums mt-1">
                  {completed} / {total} steps · {Math.round(pct * 100)}% there
                </div>
              )}
            </div>
            <button onClick={() => setEditingGoal(true)} className="p-2 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition opacity-0 group-hover:opacity-100">
              <Edit2 className="w-4 h-4" />
            </button>
          </div>
          {total > 0 && (
            <div className="mt-3 h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all" style={{ width: `${pct * 100}%` }} />
            </div>
          )}
          {goal.why && (
            <div className="mt-4 p-3 bg-orange-50 rounded-xl">
              <div className="text-[10px] uppercase tracking-wider text-orange-700 font-semibold flex items-center gap-1 mb-1">
                <Target className="w-3 h-3" /> Why I need this
              </div>
              <div className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">{goal.why}</div>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500">Roadmap</h3>
          {!addingSub && (
            <button onClick={() => setAddingSub(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add step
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
          <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-6 text-center">
            <p className="text-stone-500 text-sm">Break this goal into steps.</p>
            <p className="text-stone-400 text-xs mt-1">What do you actually need to learn, do, or apply for? Each step you add can show up in Today.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {subgoals.map((s) => {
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
              return (
                <div key={s.id} className={`bg-white rounded-xl border ${isDone ? 'border-emerald-200 bg-emerald-50/30' : 'border-stone-200'} p-3 flex items-center gap-3 group`}>
                  <button
                    onClick={() => updateSubgoal(goal.id, s.id, { status: isDone ? 'open' : 'done' })}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${isDone ? 'bg-emerald-500 border-emerald-500' : 'border-stone-300 hover:border-emerald-400'}`}
                  >
                    <Check className={`w-3.5 h-3.5 ${isDone ? 'text-white' : 'text-transparent'}`} />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm ${isDone ? 'text-stone-400 line-through' : 'text-stone-800'}`}>{s.title}</div>
                    {s.dueDate && (
                      <div className="text-[10px] uppercase tracking-wider text-stone-400">
                        Due {new Date(s.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!isDone && (
                      <button onClick={() => toggleSubgoalToday(goal.id, s.id)} title={s.activeForToday ? "Unpin from today" : "Pin to today"} className="p-1.5 hover:bg-orange-50 rounded-lg text-stone-400 hover:text-orange-600 transition">
                        {s.activeForToday ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    <button onClick={() => setEditingSubId(s.id)} className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  </div>
                  {s.activeForToday && !isDone && (
                    <div className="text-[10px] uppercase tracking-wider text-orange-600 font-semibold">today</div>
                  )}
                </div>
              );
            })}
          </div>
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <GraduationCap className="w-4 h-4" /> Education
        </h2>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
            <Plus className="w-4 h-4" /> New goal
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
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <GraduationCap className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-500 text-sm mt-2">No big goals yet.</p>
          <p className="text-stone-400 text-xs mt-1">"Apply to university X." "Get this job." "Learn this skill." Add one and break it down.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {goals.map((g) => {
            const subs = g.subgoals || [];
            const done = subs.filter((s) => s.status === 'done').length;
            const total = subs.length;
            const pct = total > 0 ? done / total : 0;
            return (
              <button key={g.id} onClick={() => setOpenGoalId(g.id)} className="w-full text-left bg-white hover:shadow-sm border border-stone-200 hover:border-stone-300 rounded-2xl p-4 transition group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-stone-800 truncate">{g.title}</div>
                    {total > 0 ? (
                      <div className="text-xs text-stone-500 tabular-nums mt-0.5">{done} / {total} steps · {Math.round(pct * 100)}%</div>
                    ) : (
                      <div className="text-xs text-stone-400 mt-0.5">No steps yet · click to break it down</div>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 flex-shrink-0" />
                </div>
                {total > 0 && (
                  <div className="mt-3 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all" style={{ width: `${pct * 100}%` }} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
