import { useMemo, useState } from 'react';
import {
  Plus, Sun, Inbox, ArrowRight, Sparkles, Check, Star, BookOpen, GraduationCap,
  Repeat, ChevronRight, Target,
} from 'lucide-react';
import CreditsBadge from '../components/CreditsBadge';
import TaskRow from '../components/TaskRow';
import { todayKey, currentTimeBlock } from '../lib/helpers';

// One unified "today item" shape used for display + completion routing.
// Real tasks: { kind: 'task', task }
// Book reads: { kind: 'book', book, todayPages, doneToday }
// Subgoals : { kind: 'subgoal', goal, subgoal }
// Habits   : { kind: 'habit', habit }  (only when pinned to today)

function pickBlockForTask(task, blocks) {
  if (task.blockId && blocks.find((b) => b.id === task.blockId)) return task.blockId;
  if (task.scheduledTime) {
    const [h, m] = task.scheduledTime.split(':').map(Number);
    const mins = h * 60 + m;
    const match = blocks.find((b) => {
      const [sh, sm] = b.start.split(':').map(Number);
      const [eh, em] = b.end.split(':').map(Number);
      const s = sh * 60 + sm;
      const e = eh * 60 + em;
      return mins >= s && mins < e;
    });
    if (match) return match.id;
  }
  return '__unassigned__';
}

export default function TodayView(props) {
  const {
    tasks, todayTasks, inboxTasks, doneToday, habits, projects, credits, timeBlocks,
    books, goals, bookProgressToday, recordReadingDone, recordReadingUndo,
    addTask, updateTask, deleteTask, setTab, addHabitAsTask, top3, toggleTop3,
    completeSubgoalForToday, uncompleteSubgoalForToday, subgoalDoneToday, now,
  } = props;

  const [quickInput, setQuickInput] = useState('');
  const [quickBlockId, setQuickBlockId] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);

  const handleAdd = (status = 'today', blockId = null) => {
    if (!quickInput.trim()) return;
    addTask(quickInput, { status, blockId });
    setQuickInput('');
    setQuickBlockId('');
  };

  const completeTask = (id) => updateTask(id, { status: 'done', completedAt: Date.now() });
  const uncompleteTask = (id) => updateTask(id, { status: 'today', completedAt: null });

  // Items per block
  const grouped = useMemo(() => {
    const out = {};
    timeBlocks.forEach((b) => { out[b.id] = []; });
    out.__unassigned__ = [];

    // Real today-tasks
    todayTasks.forEach((t) => {
      const k = pickBlockForTask(t, timeBlocks);
      (out[k] || out.__unassigned__).push({ kind: 'task', task: t, id: 't-' + t.id });
    });

    // Books currently being read
    books.filter((b) => b.status === 'reading').forEach((b) => {
      const k = b.blockId && out[b.blockId] !== undefined ? b.blockId : '__unassigned__';
      const doneToday = !!bookProgressToday[b.id];
      out[k].push({ kind: 'book', book: b, doneToday, id: 'b-' + b.id });
    });

    // Education subgoals pinned for today
    goals.forEach((g) => {
      (g.subgoals || []).forEach((s) => {
        if (s.activeForToday && s.status !== 'done') {
          const k = s.blockId && out[s.blockId] !== undefined ? s.blockId : '__unassigned__';
          const isDone = !!subgoalDoneToday[s.id];
          out[k].push({ kind: 'subgoal', goal: g, subgoal: s, doneToday: isDone, id: 's-' + s.id });
        }
      });
    });

    return out;
  }, [todayTasks, books, goals, timeBlocks, bookProgressToday, subgoalDoneToday]);

  const totalItems =
    Object.values(grouped).reduce((sum, arr) => sum + arr.length, 0);

  const top3Resolved = useMemo(() => {
    return top3
      .map((ref) => {
        if (ref.kind === 'task') {
          const t = tasks.find((x) => x.id === ref.id);
          return t ? { kind: 'task', task: t, id: 't-' + t.id } : null;
        }
        if (ref.kind === 'book') {
          const b = books.find((x) => x.id === ref.id);
          return b ? { kind: 'book', book: b, doneToday: !!bookProgressToday[b.id], id: 'b-' + b.id } : null;
        }
        if (ref.kind === 'subgoal') {
          for (const g of goals) {
            const s = (g.subgoals || []).find((x) => x.id === ref.id);
            if (s) return { kind: 'subgoal', goal: g, subgoal: s, doneToday: !!subgoalDoneToday[s.id], id: 's-' + s.id };
          }
        }
        return null;
      })
      .filter(Boolean);
  }, [top3, tasks, books, goals, bookProgressToday, subgoalDoneToday]);

  const currentBlock = currentTimeBlock(timeBlocks, now);

  const todayK = todayKey();
  const habitsForToday = habits.filter((h) => !h.completions[todayK] && !tasks.find((t) => t.fromHabitId === h.id && t.status === 'today'));

  return (
    <div className="space-y-6">
      <CreditsBadge credits={credits} />

      {/* Quick capture */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-stone-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Capture anything…"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd('today', quickBlockId || null);
            }}
            className="flex-1 bg-transparent outline-none text-stone-800 placeholder:text-stone-400"
          />
        </div>
        {quickInput.trim() && (
          <div className="mt-3 pt-3 border-t border-stone-100 space-y-2">
            <select
              value={quickBlockId}
              onChange={(e) => setQuickBlockId(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-700 text-sm"
            >
              <option value="">Pick a time block (optional)</option>
              {timeBlocks.map((b) => (
                <option key={b.id} value={b.id}>{b.label} · {b.start}–{b.end}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button onClick={() => handleAdd('today', quickBlockId || null)} className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium transition flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" /> Add to today
              </button>
              <button onClick={() => handleAdd('inbox')} className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium transition flex items-center gap-1.5">
                <Inbox className="w-3.5 h-3.5" /> Brain dump
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TOP 3 — the ADHD "big rocks" */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" /> Top 3 today
          </h2>
          <span className="text-xs text-stone-400">{top3Resolved.length} / 3</span>
        </div>
        {top3Resolved.length === 0 ? (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-5 text-center">
            <Star className="w-6 h-6 text-amber-400 mx-auto fill-amber-300" />
            <p className="text-stone-700 text-sm mt-2 font-medium">Pick up to 3 things that matter.</p>
            <p className="text-stone-500 text-xs mt-1">Tap the star on any item below to pin it. Done beats perfect.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {top3Resolved.map((item, i) => (
              <Top3Row key={item.id} item={item} index={i + 1} onUnpin={() => toggleTop3(item)}
                onCompleteTask={() => item.kind === 'task' && completeTask(item.task.id)}
                onToggleReading={() => item.kind === 'book' && (item.doneToday ? recordReadingUndo(item.book.id) : recordReadingDone(item.book.id))}
                onToggleSubgoal={() => item.kind === 'subgoal' && (item.doneToday ? uncompleteSubgoalForToday(item.goal.id, item.subgoal.id) : completeSubgoalForToday(item.goal.id, item.subgoal.id))}
              />
            ))}
          </div>
        )}
      </section>

      {/* Time blocks */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
            <Sun className="w-4 h-4 text-orange-500" /> Time blocks
          </h2>
          <button onClick={() => setTab('settings')} className="text-xs text-stone-500 hover:text-stone-700">Configure</button>
        </div>

        {totalItems === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-stone-200 p-6 text-center">
            <p className="text-stone-500 text-sm">Nothing in today's blocks yet.</p>
            <p className="text-stone-400 text-xs mt-1">Drop in books to read, education steps to take, or quick captures above.</p>
            {inboxTasks.length > 0 && (
              <button onClick={() => setTab('inbox')} className="mt-3 text-sm text-orange-600 hover:text-orange-700 font-medium inline-flex items-center gap-1">
                Pull from inbox ({inboxTasks.length}) <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {timeBlocks.map((b) => (
              <TimeBlockSection
                key={b.id}
                block={b}
                items={grouped[b.id] || []}
                isCurrent={currentBlock?.id === b.id}
                projects={projects}
                habits={habits}
                timeBlocks={timeBlocks}
                top3={top3}
                editingTaskId={editingTaskId}
                setEditingTaskId={setEditingTaskId}
                updateTask={updateTask}
                deleteTask={deleteTask}
                completeTask={completeTask}
                toggleTop3={toggleTop3}
                recordReadingDone={recordReadingDone}
                recordReadingUndo={recordReadingUndo}
                completeSubgoalForToday={completeSubgoalForToday}
                uncompleteSubgoalForToday={uncompleteSubgoalForToday}
              />
            ))}
            {(grouped.__unassigned__ || []).length > 0 && (
              <TimeBlockSection
                block={{ id: '__unassigned__', label: 'Unassigned', start: '', end: '', color: 'stone' }}
                items={grouped.__unassigned__}
                isCurrent={false}
                projects={projects}
                habits={habits}
                timeBlocks={timeBlocks}
                top3={top3}
                editingTaskId={editingTaskId}
                setEditingTaskId={setEditingTaskId}
                updateTask={updateTask}
                deleteTask={deleteTask}
                completeTask={completeTask}
                toggleTop3={toggleTop3}
                recordReadingDone={recordReadingDone}
                recordReadingUndo={recordReadingUndo}
                completeSubgoalForToday={completeSubgoalForToday}
                uncompleteSubgoalForToday={uncompleteSubgoalForToday}
              />
            )}
          </div>
        )}
      </section>

      {/* Habit nudges */}
      {habitsForToday.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2 mb-3">
            <Repeat className="w-4 h-4 text-orange-500" /> Habits for today
          </h2>
          <div className="space-y-2">
            {habitsForToday.map((h) => (
              <button key={h.id} onClick={() => addHabitAsTask(h)} className="w-full bg-white hover:bg-orange-50 border border-stone-200 hover:border-orange-200 rounded-2xl p-3 flex items-center gap-3 transition text-left group">
                <div className="w-7 h-7 rounded-lg bg-stone-100 group-hover:bg-orange-100 flex items-center justify-center transition">
                  <Repeat className="w-3.5 h-3.5 text-stone-500 group-hover:text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-stone-700 truncate">{h.name}</div>
                  {h.purpose && <div className="text-xs text-stone-400 truncate italic">{h.purpose}</div>}
                </div>
                <span className="text-xs text-orange-600 font-medium opacity-0 group-hover:opacity-100 transition">+ Add</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Done today */}
      {doneToday.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2 mb-3">
            <Check className="w-4 h-4 text-emerald-500" /> Done today ({doneToday.length})
          </h2>
          <div className="space-y-1.5">
            {doneToday.map((t) => (
              <div key={t.id} className="bg-white/60 rounded-xl border border-stone-200 px-4 py-2.5 flex items-center gap-3">
                <button onClick={() => uncompleteTask(t.id)} className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0 hover:bg-emerald-600 transition">
                  <Check className="w-3 h-3 text-white" />
                </button>
                <span className="text-stone-400 line-through text-sm flex-1">{t.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {totalItems === 0 && doneToday.length === 0 && habitsForToday.length === 0 && (
        <div className="text-center py-8">
          <Sparkles className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-400 text-sm mt-2">Start with one tiny thing.</p>
        </div>
      )}
    </div>
  );
}

function TimeBlockSection({
  block, items, isCurrent, projects, habits, timeBlocks, top3,
  editingTaskId, setEditingTaskId, updateTask, deleteTask, completeTask,
  toggleTop3, recordReadingDone, recordReadingUndo,
  completeSubgoalForToday, uncompleteSubgoalForToday,
}) {
  const color = block.color || 'stone';
  return (
    <div className={`${isCurrent ? `bg-${color}-50/60 ring-1 ring-${color}-200` : ''} rounded-2xl p-1`}>
      <div className="flex items-center gap-2 px-2 mb-2">
        <div className={`w-2 h-2 rounded-full ${isCurrent ? `bg-${color}-500 animate-pulse` : `bg-${color}-300`}`} />
        <div className="text-xs uppercase tracking-wider font-semibold text-stone-700">{block.label}</div>
        {block.start && (
          <div className="text-[10px] text-stone-400 tabular-nums">{block.start} – {block.end}</div>
        )}
        {isCurrent && (
          <div className={`text-[10px] uppercase tracking-wider text-${color}-700 font-semibold ml-auto`}>now</div>
        )}
        <div className="ml-auto text-[10px] text-stone-400">{items.length}</div>
      </div>
      {items.length === 0 ? (
        <div className="px-2 py-3 text-xs text-stone-400 italic">— empty —</div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <UnifiedItemRow
              key={item.id}
              item={item}
              projects={projects}
              habits={habits}
              timeBlocks={timeBlocks}
              isTop3={top3.find((r) => r.kind === item.kind && r.id === itemRefId(item))}
              editing={editingTaskId === itemRefId(item)}
              onStartEdit={() => item.kind === 'task' && setEditingTaskId(item.task.id)}
              onSaveEdit={(patch) => { updateTask(item.task.id, patch); setEditingTaskId(null); }}
              onCancelEdit={() => setEditingTaskId(null)}
              onComplete={() => {
                if (item.kind === 'task') completeTask(item.task.id);
                if (item.kind === 'book') item.doneToday ? recordReadingUndo(item.book.id) : recordReadingDone(item.book.id);
                if (item.kind === 'subgoal') item.doneToday ? uncompleteSubgoalForToday(item.goal.id, item.subgoal.id) : completeSubgoalForToday(item.goal.id, item.subgoal.id);
              }}
              onDelete={() => item.kind === 'task' && deleteTask(item.task.id)}
              onTogglePin={() => toggleTop3(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function itemRefId(item) {
  if (item.kind === 'task') return item.task.id;
  if (item.kind === 'book') return item.book.id;
  if (item.kind === 'subgoal') return item.subgoal.id;
  return null;
}

function UnifiedItemRow({ item, projects, habits, timeBlocks, isTop3, editing, onStartEdit, onSaveEdit, onCancelEdit, onComplete, onDelete, onTogglePin }) {
  if (item.kind === 'task') {
    return (
      <div className="relative">
        <TaskRow
          task={item.task}
          projects={projects}
          habits={habits}
          timeBlocks={timeBlocks}
          isTop3={!!isTop3}
          editing={editing}
          onStartEdit={onStartEdit}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          onComplete={onComplete}
          onDelete={onDelete}
        />
        {!editing && (
          <button onClick={onTogglePin} title={isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'} className="absolute top-2 right-12 p-1 rounded text-stone-300 hover:text-amber-500 transition opacity-0 hover:opacity-100 group-hover:opacity-100">
            <Star className={`w-4 h-4 ${isTop3 ? 'text-amber-500 fill-amber-400' : ''}`} />
          </button>
        )}
      </div>
    );
  }

  if (item.kind === 'book') {
    const b = item.book;
    const next = b.currentPage + b.dailyGoalPages;
    return (
      <div className={`bg-white rounded-2xl border ${item.doneToday ? 'border-emerald-200 bg-emerald-50/30' : 'border-stone-200'} p-4 flex items-center gap-3 group`}>
        <button onClick={onComplete} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${item.doneToday ? 'bg-emerald-500 border-emerald-500' : 'border-stone-300 hover:border-emerald-400'}`}>
          <Check className={`w-3.5 h-3.5 ${item.doneToday ? 'text-white' : 'text-transparent'}`} />
        </button>
        <div className="flex-1 min-w-0">
          <div className={`flex items-center gap-2 flex-wrap ${item.doneToday ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
            <BookOpen className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
            <span className="font-medium">Read {b.dailyGoalPages} pages</span>
            <span className="text-xs text-stone-500">·</span>
            <span className="text-xs text-stone-600 truncate">{b.title}</span>
          </div>
          <div className="text-[10px] uppercase tracking-wider text-stone-400 mt-0.5 tabular-nums">
            page {b.currentPage} → {b.totalPages ? Math.min(next, b.totalPages) : next}
          </div>
        </div>
        <button onClick={onTogglePin} title={isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'} className="p-1 rounded text-stone-300 hover:text-amber-500 transition">
          <Star className={`w-4 h-4 ${isTop3 ? 'text-amber-500 fill-amber-400' : ''}`} />
        </button>
      </div>
    );
  }

  if (item.kind === 'subgoal') {
    const g = item.goal;
    const s = item.subgoal;
    return (
      <div className={`bg-white rounded-2xl border ${item.doneToday ? 'border-emerald-200 bg-emerald-50/30' : 'border-stone-200'} p-4 flex items-center gap-3 group`}>
        <button onClick={onComplete} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${item.doneToday ? 'bg-emerald-500 border-emerald-500' : 'border-stone-300 hover:border-emerald-400'}`}>
          <Check className={`w-3.5 h-3.5 ${item.doneToday ? 'text-white' : 'text-transparent'}`} />
        </button>
        <div className="flex-1 min-w-0">
          <div className={`flex items-center gap-2 flex-wrap ${item.doneToday ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
            <GraduationCap className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
            <span>{s.title}</span>
          </div>
          <div className="text-[10px] uppercase tracking-wider text-stone-400 mt-0.5 truncate">
            from goal: {g.title}
          </div>
        </div>
        <button onClick={onTogglePin} title={isTop3 ? 'Unpin from Top 3' : 'Pin to Top 3'} className="p-1 rounded text-stone-300 hover:text-amber-500 transition">
          <Star className={`w-4 h-4 ${isTop3 ? 'text-amber-500 fill-amber-400' : ''}`} />
        </button>
      </div>
    );
  }

  return null;
}

function Top3Row({ item, index, onUnpin, onCompleteTask, onToggleReading, onToggleSubgoal }) {
  const label =
    item.kind === 'task'    ? item.task.text :
    item.kind === 'book'    ? `Read ${item.book.dailyGoalPages} pages of ${item.book.title}` :
    item.kind === 'subgoal' ? item.subgoal.title :
    '';
  const icon =
    item.kind === 'book'    ? <BookOpen className="w-3.5 h-3.5 text-amber-600" /> :
    item.kind === 'subgoal' ? <GraduationCap className="w-3.5 h-3.5 text-orange-600" /> :
    null;
  const isDone = item.doneToday || item.task?.status === 'done';
  return (
    <div className={`bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border-2 ${isDone ? 'border-emerald-300' : 'border-amber-200'} p-3 flex items-center gap-3 group`}>
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        {index}
      </div>
      <button
        onClick={() => {
          if (item.kind === 'task') onCompleteTask();
          else if (item.kind === 'book') onToggleReading();
          else if (item.kind === 'subgoal') onToggleSubgoal();
        }}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${isDone ? 'bg-emerald-500 border-emerald-500' : 'border-stone-400 hover:border-emerald-400'}`}
      >
        <Check className={`w-3 h-3 ${isDone ? 'text-white' : 'text-transparent'}`} />
      </button>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium flex items-center gap-1.5 flex-wrap ${isDone ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
          {icon}
          <span>{label}</span>
        </div>
      </div>
      <button onClick={onUnpin} title="Unpin" className="text-stone-400 hover:text-stone-700 transition opacity-0 group-hover:opacity-100">
        <Star className="w-4 h-4 fill-amber-300 text-amber-500" />
      </button>
    </div>
  );
}
