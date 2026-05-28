import { Fragment, useMemo, useState } from 'react';
import {
  Plus, Sun, Inbox, ArrowRight, Sparkles, Check, Star, BookOpen, GraduationCap,
  Repeat, Clock, ChevronDown, ChevronRight, X, FileText, ListChecks, Calendar, RotateCcw,
} from 'lucide-react';
import TaskRow from '../components/TaskRow';
import TimeBlockEditor from '../components/TimeBlockEditor';
import DayCalendar from '../components/DayCalendar';
import {
  todayKey, currentTimeBlock, isCompletionDone, isHabitActiveOnDate, getHabitSubProgress,
  parseHM, formatTime,
} from '../lib/helpers';
import { getCalibration, fmtMins, realisticMinutes, getActualMinutes } from '../lib/estimate';

// One unified "today item" shape used for display + completion routing.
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
    tasks, todayTasks, laterTasks, doneToday, habits, projects, credits, timeBlocks,
    templateTimeBlocks, setTimeBlocks, setBlocksForToday, hasTodayOverride,
    books, goals, bookProgressToday, recordReadingDone, recordReadingUndo,
    addTask, updateTask, deleteTask, setTab, addHabitAsTask, top3, toggleTop3,
    completeSubgoalForToday, uncompleteSubgoalForToday, subgoalDoneToday, now,
    notes, openNoteFromTask, moveItemToBlock,
    toggleHabit, toggleHabitSubStep,
    showReturn, returnGap, onDismissReturn, onClearSlate, convertTaskToNote,
  } = props;

  const [showDayPlanEditor, setShowDayPlanEditor] = useState(false);
  // Touch devices can't use DayCalendar's drag-to-resize (mousedown/mousemove
  // don't fire). Default to list mode on small viewports so the editor works.
  const isTouch = typeof window !== 'undefined' && (
    window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768
  );
  const [editorMode, setEditorMode] = useState(isTouch ? 'list' : 'calendar'); // 'list' | 'calendar'
  // Local working copy while editing — only commits to dayPlans / timeBlocks
  // when the user presses "Save for today" or "Save as default".
  const [draftBlocks, setDraftBlocks] = useState(null);
  const openDayPlanEditor = () => {
    setDraftBlocks(timeBlocks);
    setShowDayPlanEditor(true);
  };
  const closeDayPlanEditor = () => {
    setShowDayPlanEditor(false);
    setDraftBlocks(null);
  };
  const saveForToday = () => {
    if (setBlocksForToday) setBlocksForToday(draftBlocks);
    closeDayPlanEditor();
  };
  const saveAsDefault = () => {
    if (setTimeBlocks) setTimeBlocks(draftBlocks);
    // Wipe today's override so the new template shows through.
    if (setBlocksForToday) setBlocksForToday(null);
    closeDayPlanEditor();
  };
  const revertToDefault = () => {
    if (!confirm("Drop today's custom plan and use the default template?")) return;
    if (setBlocksForToday) setBlocksForToday(null);
  };

  const [quickInput, setQuickInput] = useState('');
  const [quickBlockId, setQuickBlockId] = useState('');
  const [quickEstimate, setQuickEstimate] = useState(null); // minutes or null
  const [editingTaskId, setEditingTaskId] = useState(null);
  // P5 "just one thing" — overwhelm escape hatch. When true, the day collapses to
  // a single suggested task and everything else is hidden.
  const [justOne, setJustOne] = useState(false);

  // === Drag and drop state ===
  // dragItem = { kind, id } when a row is being dragged; null otherwise.
  // dragOverBlockId = the block currently under the cursor (for highlight).
  const [dragItem, setDragItem] = useState(null);
  const [dragOverBlockId, setDragOverBlockId] = useState(null);
  const handleDrop = (toBlockId, fromKind, fromId) => {
    if (moveItemToBlock) moveItemToBlock({ kind: fromKind, id: fromId }, toBlockId);
    setDragItem(null);
    setDragOverBlockId(null);
  };

  const handleAdd = (status = 'today', blockId = null) => {
    if (!quickInput.trim()) return;
    addTask(quickInput, { status, blockId, estimatedMinutes: quickEstimate });
    setQuickInput('');
    setQuickBlockId('');
    setQuickEstimate(null);
  };

  const completeTask = (id) => updateTask(id, { status: 'done', completedAt: Date.now() });
  const uncompleteTask = (id) => updateTask(id, { status: 'today', completedAt: null });

  // Items per block. Tasks, books, subgoals AND habits (when blocked + active today)
  // all share one bucket so the rendered day reads as a single timeline.
  const grouped = useMemo(() => {
    const out = {};
    timeBlocks.forEach((b) => { out[b.id] = []; });
    out.__unassigned__ = [];

    todayTasks.forEach((t) => {
      const k = pickBlockForTask(t, timeBlocks);
      (out[k] || out.__unassigned__).push({ kind: 'task', task: t, id: 't-' + t.id });
    });

    books.filter((b) => b.status === 'reading').forEach((b) => {
      const k = b.blockId && out[b.blockId] !== undefined ? b.blockId : '__unassigned__';
      const doneToday = !!bookProgressToday[b.id];
      out[k].push({ kind: 'book', book: b, doneToday, id: 'b-' + b.id });
    });

    goals.forEach((g) => {
      (g.subgoals || []).forEach((s) => {
        if (s.activeForToday && s.status !== 'done') {
          const k = s.blockId && out[s.blockId] !== undefined ? s.blockId : '__unassigned__';
          const isDone = !!subgoalDoneToday[s.id];
          out[k].push({ kind: 'subgoal', goal: g, subgoal: s, doneToday: isDone, id: 's-' + s.id });
        }
      });
    });

    // Habits with a block + active today (per daysOfWeek) render inline as
    // routines. Habits without a block live in the "Habits to add to today"
    // nudge section below — same as before.
    const todayKStr = todayKey();
    (habits || []).forEach((h) => {
      if (!h.blockId) return;
      if (!isHabitActiveOnDate(h, now)) return;
      const k = out[h.blockId] !== undefined ? h.blockId : '__unassigned__';
      const done = isCompletionDone(h.completions?.[todayKStr]);
      out[k].push({ kind: 'habit', habit: h, doneToday: done, id: 'h-' + h.id });
    });

    return out;
  }, [todayTasks, books, goals, habits, timeBlocks, bookProgressToday, subgoalDoneToday, now]);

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
  // Phase 2 timeline: minutes-since-midnight for "now", and the index of the first
  // block that starts after now (the "next" block). The now-line renders just before
  // that index, so it lands right after the current block and reads past → now → next.
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowMarkerIndex = (() => {
    for (let i = 0; i < timeBlocks.length; i++) {
      const s = parseHM(timeBlocks[i].start);
      if (s != null && s > nowMin) return i;
    }
    return timeBlocks.length; // now is past every block's start → marker at the end
  })();

  // P5: pick the ONE task to surface in "just one thing" mode.
  // Priority: a still-open Top-3 task → the current time block's first task → the
  // oldest today task. Returns null when there are no today tasks at all.
  const oneThing = useMemo(() => {
    for (const r of top3) {
      if (r.kind === 'task') {
        const t = todayTasks.find((x) => x.id === r.id);
        if (t) return t;
      }
    }
    if (currentBlock) {
      const inBlock = todayTasks.find((t) => pickBlockForTask(t, timeBlocks) === currentBlock.id);
      if (inBlock) return inBlock;
    }
    return todayTasks.length ? todayTasks[todayTasks.length - 1] : null;
  }, [top3, todayTasks, currentBlock, timeBlocks]);

  const todayK = todayKey();
  // Every habit active today (per its daysOfWeek), in HabitsView order. Powers
  // the "Today's habits" checklist strip — a quick top-of-page place to tick
  // off daily routines without scrolling to find their block.
  const habitsForChecklist = habits.filter((h) => isHabitActiveOnDate(h, now));
  // Nudge section: habits without a block + not done + not already a task. Now
  // redundant with the checklist strip but kept as a compact prompt for habits
  // the user might want to convert into a full task today (e.g. "add to today").
  const habitsForToday = habits.filter((h) => {
    if (!isHabitActiveOnDate(h, now)) return false;
    if (h.blockId && timeBlocks.find((b) => b.id === h.blockId)) return false;
    if (isCompletionDone(h.completions?.[todayK])) return false;
    if (tasks.find((t) => t.fromHabitId === h.id && t.status === 'today')) return false;
    return true;
  });

  return (
    <div className="space-y-10">
      {/* Return ritual — warm, no-guilt welcome after a multi-day absence.
          Inline + dismissible (never a modal), echoes the "stay kind to future-you" voice. */}
      {showReturn && (
        <section aria-label="Welcome back" className="pn-card px-4 py-3.5 flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-oxblood-400 mt-1 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="eyebrow mb-0.5">welcome back</div>
            <div className="font-display italic text-[19px] text-ink leading-snug">
              Today's a fresh page. Start with one thing?
            </div>
            <div className="flex items-center gap-4 mt-2.5">
              <button
                onClick={() => { setJustOne(true); onDismissReturn(); }}
                className="font-body text-[13px] text-paper bg-oxblood-500 hover:bg-oxblood-600 px-3 py-1.5 rounded-notebook transition"
              >
                Start with one thing
              </button>
              <button
                onClick={onClearSlate}
                className="font-body italic text-[13px] text-ink-400 hover:text-oxblood-500 transition"
              >
                clear the slate
              </button>
            </div>
          </div>
          <button onClick={onDismissReturn} aria-label="Dismiss" className="p-1.5 text-ink-300 hover:text-ink transition flex-shrink-0">
            <X className="w-4 h-4" />
          </button>
        </section>
      )}
      {/* Quick capture — inviting blank line on the page */}
      <div className="relative">
        <div className="absolute left-1 top-2.5 text-oxblood-400 text-sm">✎</div>
        <input
          type="text"
          placeholder="capture anything…"
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd('today', quickBlockId || null);
          }}
          className="w-full pl-7 pb-2 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic text-[16px] font-body"
          style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
        />
        {quickInput.trim() && (
          <div className="mt-3 space-y-2">
            <EstimatePickerRow value={quickEstimate} onChange={setQuickEstimate} tasks={tasks} />
            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={quickBlockId}
                onChange={(e) => setQuickBlockId(e.target.value)}
                className="px-2 py-1 text-[12px] font-mono text-ink bg-transparent border border-paper-400 rounded-notebook outline-none"
              >
                <option value="">no block</option>
                {timeBlocks.map((b) => (
                  <option key={b.id} value={b.id}>{b.label} · {b.start}–{b.end}</option>
                ))}
              </select>
              <button
                onClick={() => handleAdd('today', quickBlockId || null)}
                className="px-3 py-1 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[12px] font-display italic"
              >
                add to today
              </button>
              <button
                onClick={() => handleAdd('later')}
                className="text-ink-300 hover:text-ink text-[12px] font-display italic"
                title="Save for later — won't appear today"
              >
                save for later
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TODAY'S HABITS — quick checklist strip. Renders whenever the user has
          any habits at all; if today's day-of-week filter excludes all of them,
          the strip shows an empty-state line so it isn't silently invisible. */}
      {habits.length > 0 && (
        <DailyHabitsStrip
          habits={habitsForChecklist}
          allHabitCount={habits.length}
          timeBlocks={timeBlocks}
          toggleHabit={toggleHabit}
          toggleHabitSubStep={toggleHabitSubStep}
          setTab={setTab}
        />
      )}

      {/* TOP 3 — written intentions */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display italic text-[22px] font-medium text-ink">
            Three things that matter
          </h2>
          <span className="font-mono text-[10px] text-ink-300 tracking-[.15em] uppercase">
            top · {top3Resolved.length} / 3
          </span>
        </div>
        {top3Resolved.length === 0 ? (
          <div className="pn-card px-6 py-5 text-center">
            <p className="font-display italic text-[15px] text-ink">
              Pick up to three things that matter.
            </p>
            <p className="text-[12px] text-ink-300 mt-1 italic">
              Tap the star on any line below. Done beats perfect.
            </p>
          </div>
        ) : (
          <ol className="pl-2">
            {top3Resolved.map((item, i) => (
              <Top3Row
                key={item.id}
                item={item}
                index={i + 1}
                onUnpin={() => toggleTop3(item)}
                onCompleteTask={() => item.kind === 'task' && completeTask(item.task.id)}
                onToggleReading={() => item.kind === 'book' && (item.doneToday ? recordReadingUndo(item.book.id) : recordReadingDone(item.book.id))}
                onToggleSubgoal={() => item.kind === 'subgoal' && (item.doneToday ? uncompleteSubgoalForToday(item.goal.id, item.subgoal.id) : completeSubgoalForToday(item.goal.id, item.subgoal.id))}
              />
            ))}
          </ol>
        )}
      </section>

      {/* TIME BLOCKS — journal entries */}
      <section>
        <div className="flex items-baseline justify-between mb-3 flex-wrap gap-2">
          <h2 className="font-display italic text-[22px] font-medium text-ink">
            The day, in entries
            {hasTodayOverride && (
              <span className="ml-2 font-mono not-italic text-[10px] uppercase tracking-[.15em] text-oxblood-500">
                custom today
              </span>
            )}
          </h2>
          <div className="flex items-center gap-3 text-[12px]">
            {hasTodayOverride && (
              <button
                onClick={revertToDefault}
                className="font-display italic text-ink-300 hover:text-ink flex items-center gap-1"
                title="Drop today's override and fall back to the default template"
              >
                <RotateCcw className="w-3 h-3" /> use default
              </button>
            )}
            {!justOne && totalItems > 0 && (
              <button
                onClick={() => setJustOne(true)}
                className="font-display italic text-ink-300 hover:text-oxblood-500 flex items-center gap-1"
                title="Hide everything except one thing"
              >
                <Sparkles className="w-3 h-3" /> just one thing
              </button>
            )}
            <button
              onClick={openDayPlanEditor}
              className="font-display italic text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
            >
              <Calendar className="w-3 h-3" /> edit today's plan
            </button>
          </div>
        </div>

        {showDayPlanEditor && draftBlocks && (
          <div className="pn-card p-4 mb-4" style={{ borderColor: 'var(--pn-accent-soft)' }}>
            <div className="flex items-baseline justify-between mb-3 gap-2 flex-wrap">
              <div>
                <div className="font-display italic text-[16px] text-ink">Edit today's plan</div>
                <div className="text-[11px] text-ink-300 italic">
                  Customize blocks for {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}. Save just for today, or update your default template.
                </div>
              </div>
              {/* List/Calendar toggle — calendar mode hidden on touch devices
                  since drag-to-resize requires mouse events. */}
              <div className="hidden md:inline-flex border border-paper-400 rounded-notebook overflow-hidden">
                <button
                  onClick={() => setEditorMode('calendar')}
                  className={`px-3 py-1 text-[11px] font-display italic transition ${editorMode === 'calendar' ? 'bg-oxblood-500 text-paper' : 'bg-transparent text-ink-500 hover:text-ink'}`}
                >Calendar</button>
                <button
                  onClick={() => setEditorMode('list')}
                  className={`px-3 py-1 text-[11px] font-display italic transition ${editorMode === 'list' ? 'bg-oxblood-500 text-paper' : 'bg-transparent text-ink-500 hover:text-ink'}`}
                >List</button>
              </div>
            </div>

            {editorMode === 'calendar' ? (
              <DayCalendar blocks={draftBlocks} setBlocks={setDraftBlocks} />
            ) : (
              <TimeBlockEditor blocks={draftBlocks} setBlocks={setDraftBlocks} />
            )}

            <div className="flex gap-2 mt-3 pt-3 border-t border-paper-300/60 flex-wrap">
              <button
                onClick={saveForToday}
                className="flex-1 min-w-[140px] px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[13px]"
              >Save for today only</button>
              <button
                onClick={saveAsDefault}
                className="flex-1 min-w-[140px] px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook font-display italic text-[13px] transition"
              >Save as default template</button>
              <button
                onClick={closeDayPlanEditor}
                className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic"
              >Cancel</button>
            </div>
          </div>
        )}

        {justOne ? (
          <OneThingFocus
            task={oneThing}
            onComplete={() => { if (oneThing) completeTask(oneThing.id); }}
            onExit={() => setJustOne(false)}
          />
        ) : (
        <>
        <DayPlannedSummary todayTasks={todayTasks} tasks={tasks} />

        {totalItems === 0 ? (
          <div className="pn-card px-6 py-6 text-center">
            <p className="font-body italic text-[14px] text-ink-500">
              Nothing in today's entries yet.
            </p>
            <p className="text-[12px] text-ink-300 mt-1 italic">
              Drop in a book to read, an education step, or a quick capture above.
            </p>
            {laterTasks.length > 0 && (
              <p className="mt-3 font-display italic text-[12px] text-ink-300">
                {laterTasks.length} item{laterTasks.length === 1 ? '' : 's'} parked for later — see below.
              </p>
            )}
          </div>
        ) : (
          <div>
            {/* Unsorted at the TOP — this is the merged-inbox surface. Always rendered
                (even when empty, except when nothing else exists either) so quick
                captures have a visible home and drags have a valid drop target. */}
            {((grouped.__unassigned__ || []).length > 0 || dragItem) && (
              <TimeBlockSection
                block={{ id: '__unassigned__', label: 'Unsorted', start: '', end: '' }}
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
                toggleHabit={toggleHabit}
                toggleHabitSubStep={toggleHabitSubStep}
                convertTaskToNote={convertTaskToNote}
                notes={notes}
                openNoteFromTask={openNoteFromTask}
                allTasks={tasks}
                dragItem={dragItem}
                setDragItem={setDragItem}
                dragOverBlockId={dragOverBlockId}
                setDragOverBlockId={setDragOverBlockId}
                onDropToBlock={handleDrop}
              />
            )}
            {timeBlocks.map((b, i) => {
              const endM = parseHM(b.end);
              const isPast = endM != null && endM <= nowMin && currentBlock?.id !== b.id;
              return (
              <Fragment key={b.id}>
              {i === nowMarkerIndex && <NowMarker now={now} />}
              <TimeBlockSection
                block={b}
                items={grouped[b.id] || []}
                isCurrent={currentBlock?.id === b.id}
                isPast={isPast}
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
                toggleHabit={toggleHabit}
                toggleHabitSubStep={toggleHabitSubStep}
                convertTaskToNote={convertTaskToNote}
                notes={notes}
                openNoteFromTask={openNoteFromTask}
                allTasks={tasks}
                dragItem={dragItem}
                setDragItem={setDragItem}
                dragOverBlockId={dragOverBlockId}
                setDragOverBlockId={setDragOverBlockId}
                onDropToBlock={handleDrop}
              />
              </Fragment>
              );
            })}
            {nowMarkerIndex >= timeBlocks.length && <NowMarker now={now} />}
          </div>
        )}
        </>
        )}
      </section>

      {/* Habit nudges */}
      {habitsForToday.length > 0 && (
        <section>
          <h2 className="font-display italic text-[20px] font-medium text-ink mb-3">
            Habits to add to today
          </h2>
          <div className="space-y-1">
            {habitsForToday.map((h) => (
              <button
                key={h.id}
                onClick={() => addHabitAsTask(h)}
                className="w-full text-left py-2 px-2 flex items-center gap-3 group border-b border-paper-300/60 transition"
              >
                <Repeat className="w-3.5 h-3.5 text-ink-300 group-hover:text-oxblood-500" />
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] text-ink truncate">{h.name}</div>
                  {h.purpose && <div className="text-[12px] text-ink-300 italic truncate">{h.purpose}</div>}
                </div>
                <span className="font-display italic text-[12px] text-oxblood-500 opacity-0 group-hover:opacity-100 transition">
                  + add
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Later — parked items the user explicitly deferred from today */}
      {laterTasks && laterTasks.length > 0 && (
        <LaterSection
          laterTasks={laterTasks}
          updateTask={updateTask}
          deleteTask={deleteTask}
          notes={notes}
          openNoteFromTask={openNoteFromTask}
        />
      )}

      {/* Done today */}
      {doneToday.length > 0 && (
        <section>
          <h2 className="font-display italic text-[20px] font-medium text-ink mb-3">
            Finished today <span className="text-ink-300">({doneToday.length})</span>
          </h2>
          <div className="space-y-1">
            {doneToday.map((t) => (
              <div key={t.id} className="flex items-center gap-3 py-1.5 px-2">
                <button
                  onClick={() => uncompleteTask(t.id)}
                  className="w-4 h-4 rounded-[2px] bg-oxblood-500 hover:bg-oxblood-600 flex items-center justify-center text-paper flex-shrink-0"
                  title="Un-finish"
                >
                  <Check className="w-2.5 h-2.5" />
                </button>
                <span className="text-ink-300 line-through text-[14px] flex-1">{t.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {totalItems === 0 && doneToday.length === 0 && habitsForToday.length === 0 && (
        <div className="text-center py-12">
          <Sparkles className="w-5 h-5 text-ink-300 mx-auto" />
          <p className="font-display italic text-[14px] text-ink-300 mt-2">— start with one tiny thing —</p>
        </div>
      )}
    </div>
  );
}

// === Today's habits strip ===
// Compact checklist of every habit active today (per daysOfWeek), regardless
// of whether it has a block. Sits near the top of the Do view so daily routines
// are the first thing to tick — like a morning checklist.
//
// Habits with sub-steps show progress (e.g. "2/4") and expand inline; their
// main checkbox ticks every step at once. Block names render as faint tags
// so the user keeps the time-of-day context without scrolling.
function DailyHabitsStrip({ habits, allHabitCount, timeBlocks, toggleHabit, toggleHabitSubStep, setTab }) {
  const todayK = todayKey();
  const [expandedId, setExpandedId] = useState(null);

  // Sort: not-done first (by block start, then habit name); done at the bottom.
  const blockOrder = (h) => {
    if (!h.blockId) return 99999;
    const b = timeBlocks.find((x) => x.id === h.blockId);
    if (!b) return 99998;
    const [hr, mn] = (b.start || '00:00').split(':').map(Number);
    return hr * 60 + mn;
  };
  const isDone = (h) => isCompletionDone(h.completions?.[todayK]);
  const sorted = [...habits].sort((a, b) => {
    const ad = isDone(a) ? 1 : 0;
    const bd = isDone(b) ? 1 : 0;
    if (ad !== bd) return ad - bd;
    return blockOrder(a) - blockOrder(b);
  });

  const doneCount = sorted.filter(isDone).length;

  // Empty state: user has habits, but none are scheduled for today's day-of-week.
  // Better than a silently absent section — explain *why* it's empty.
  if (sorted.length === 0) {
    return (
      <section>
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="font-display italic text-[20px] font-medium text-ink flex items-center gap-2">
            <Repeat className="w-4 h-4 text-oxblood-500" /> Today's habits
          </h2>
        </div>
        <p className="font-body italic text-[12px] text-ink-500">
          You have {allHabitCount} habit{allHabitCount === 1 ? '' : 's'}, but none are scheduled for today's day of the week.
          {setTab && (
            <> <button onClick={() => setTab('habits')} className="text-oxblood-500 hover:text-oxblood-600 font-display italic">Edit schedule →</button></>
          )}
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="font-display italic text-[20px] font-medium text-ink flex items-center gap-2">
          <Repeat className="w-4 h-4 text-oxblood-500" /> Today's habits
        </h2>
        <span className="font-mono text-[10px] text-ink-300 tracking-[.15em] uppercase tabular-nums">
          {doneCount} / {sorted.length}
        </span>
      </div>
      <div>
        {sorted.map((h) => {
          const done = isDone(h);
          const sub = getHabitSubProgress(h, todayK);
          const hasSubs = sub.total > 0;
          const block = h.blockId && timeBlocks.find((b) => b.id === h.blockId);
          const expanded = expandedId === h.id;
          const completion = h.completions?.[todayK];
          const subStepDone = (sid) => {
            if (completion === true) return true;
            if (!completion) return false;
            return !!completion.subSteps?.[sid];
          };
          return (
            <div key={h.id} className="border-b border-paper-300/60">
              <div className="group flex items-center gap-3 py-2">
                <button
                  onClick={() => toggleHabit(h.id, todayK)}
                  className={`w-5 h-5 rounded-[2px] border flex items-center justify-center flex-shrink-0 transition ${done ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 text-transparent hover:border-oxblood-500 hover:text-paper'}`}
                  title={done ? 'Mark not done' : 'Mark done'}
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  onClick={() => hasSubs && setExpandedId(expanded ? null : h.id)}
                  className={`flex-1 text-left flex items-baseline gap-2 flex-wrap ${hasSubs ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <span className={`text-[14px] ${done ? 'text-ink-300 line-through' : 'text-ink'}`}>{h.name}</span>
                  {block && (
                    <span className="font-display italic text-[11px] text-ink-300 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" /> {block.label}
                    </span>
                  )}
                  {hasSubs && (
                    <span className="font-mono text-[10px] text-ink-300 tabular-nums flex items-center gap-0.5">
                      {sub.done}/{sub.total}
                      {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    </span>
                  )}
                </button>
              </div>
              {hasSubs && expanded && (
                <div className="ml-8 pb-2 space-y-0.5">
                  {h.subSteps.map((s) => {
                    const sd = subStepDone(s.id);
                    return (
                      <button
                        key={s.id}
                        onClick={() => toggleHabitSubStep && toggleHabitSubStep(h.id, s.id, todayK)}
                        className="flex items-center gap-2 w-full text-left py-0.5 group/sub"
                      >
                        <span className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center transition ${sd ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 text-transparent group-hover/sub:border-oxblood-500'}`}>
                          <Check className="w-2 h-2" />
                        </span>
                        <span className={`text-[12px] ${sd ? 'text-ink-300 line-through' : 'text-ink'}`}>{s.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// === Time block as a journal entry ===
// P5 "just one thing": one task, big and calm, with a gentle exit. When the task is
// completed it leaves today, the parent recomputes the next one, and this re-renders
// with it — so the user can chip through one-at-a-time without the full list.
function OneThingFocus({ task, onComplete, onExit }) {
  if (!task) {
    return (
      <div className="pn-card px-6 py-10 text-center">
        <p className="font-display italic text-[18px] text-ink">Nothing to focus on right now.</p>
        <p className="text-[12px] text-ink-300 mt-1 italic">Capture something above, or take the win.</p>
        <button onClick={onExit} className="mt-5 font-display italic text-[13px] text-oxblood-500 hover:text-oxblood-600">
          show the whole day
        </button>
      </div>
    );
  }
  return (
    <div className="pn-card px-6 py-10 text-center">
      <div className="eyebrow mb-3">just this one</div>
      <p className="font-display text-[26px] text-ink leading-snug mb-7">{task.text}</p>
      <div className="flex items-center justify-center gap-5">
        <button
          onClick={onComplete}
          className="font-body text-[14px] text-paper bg-oxblood-500 hover:bg-oxblood-600 px-4 py-2 rounded-notebook transition"
        >
          Mark it done
        </button>
        <button onClick={onExit} className="font-display italic text-[13px] text-ink-400 hover:text-oxblood-500 transition">
          show the whole day
        </button>
      </div>
    </div>
  );
}

// Phase 2 timeline: a thin "now" line that separates past blocks from upcoming ones.
function NowMarker({ now }) {
  return (
    <div className="grid grid-cols-[80px_1fr] gap-4 items-center py-1.5" aria-hidden="true">
      <div className="font-mono text-[10px] uppercase tracking-[.18em] text-oxblood-500 text-right pr-1">now</div>
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-oxblood-500 flex-shrink-0" />
        <span className="flex-1 h-px bg-oxblood-300" />
        <span className="font-mono text-[10px] text-oxblood-500 tabular-nums">{formatTime(now)}</span>
      </div>
    </div>
  );
}

function TimeBlockSection({
  block, items, isCurrent, isPast, projects, habits, timeBlocks, top3,
  editingTaskId, setEditingTaskId, updateTask, deleteTask, completeTask,
  toggleTop3, recordReadingDone, recordReadingUndo,
  completeSubgoalForToday, uncompleteSubgoalForToday,
  toggleHabit, toggleHabitSubStep,
  convertTaskToNote,
  notes, openNoteFromTask, allTasks,
  dragItem, setDragItem, dragOverBlockId, setDragOverBlockId, onDropToBlock,
}) {
  const isUnassigned = block.id === '__unassigned__';
  const isDragOver = dragOverBlockId === block.id;
  const isDragActive = !!dragItem;

  // Build container style: existing current-block treatment + drop highlight on top.
  let containerStyle = isCurrent
    ? { background: 'linear-gradient(90deg, rgba(124,45,18,.06), transparent 60%)', borderLeft: '2px solid var(--pn-accent)', paddingLeft: '12px', marginLeft: '-12px' }
    : {};
  if (isDragOver) {
    containerStyle = {
      ...containerStyle,
      background: 'linear-gradient(90deg, rgba(124,45,18,.12), rgba(124,45,18,.04) 70%)',
      outline: '1.5px dashed var(--pn-accent)',
      outlineOffset: '2px',
      borderRadius: '2px',
    };
  } else if (isDragActive) {
    containerStyle = { ...containerStyle, outline: '1px dashed var(--pn-hairline)', outlineOffset: '2px', borderRadius: '2px' };
  }

  return (
    <div
      onDragOver={(e) => {
        if (!dragItem) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverBlockId !== block.id) setDragOverBlockId(block.id);
      }}
      onDragLeave={(e) => {
        // Only clear when leaving the section itself, not when moving between children
        if (!e.currentTarget.contains(e.relatedTarget)) {
          if (dragOverBlockId === block.id) setDragOverBlockId(null);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (!dragItem) return;
        onDropToBlock(block.id, dragItem.kind, dragItem.id);
      }}
      className={`grid grid-cols-[80px_1fr] gap-4 py-4 border-t border-paper-400 ${isPast && !isDragOver ? 'opacity-50 hover:opacity-100' : ''} transition-all`}
      style={containerStyle}
    >
      <div className="font-mono text-[11px] text-ink-300 leading-tight tabular-nums">
        {isUnassigned ? (
          <span className="italic">—</span>
        ) : (
          <>
            {block.start}<br/>—<br/>{block.end}
          </>
        )}
        {isCurrent && (
          <div className="mt-2 font-display not-italic text-[10px] uppercase tracking-[.18em] text-oxblood-500">
            now
          </div>
        )}
      </div>
      <div>
        <div className={`font-display italic text-[19px] mb-2 ${isCurrent ? 'text-ink' : 'text-ink-500'}`}>
          {block.label}
          <span className="ml-2 font-mono not-italic text-[10px] text-ink-300 tracking-[.1em]">
            {items.length === 0 ? '' : `· ${items.length}`}
          </span>
        </div>
        {items.length === 0 ? (
          <div className={`font-body italic text-[12px] ${isDragOver ? 'text-oxblood-500 font-display' : 'text-ink-300'}`}>
            {isDragOver ? '↓ drop here' : isDragActive ? '— drop into this block —' : '— empty —'}
          </div>
        ) : (
          <div>
            {items.map((item) => (
              <UnifiedItemRow
                key={item.id}
                item={item}
                projects={projects}
                habits={habits}
                timeBlocks={timeBlocks}
                isTop3={!!top3.find((r) => r.kind === item.kind && r.id === itemRefId(item))}
                editing={editingTaskId === itemRefId(item)}
                onStartEdit={() => item.kind === 'task' && setEditingTaskId(item.task.id)}
                onSaveEdit={(patch) => { updateTask(item.task.id, patch); setEditingTaskId(null); }}
                onCancelEdit={() => setEditingTaskId(null)}
                onComplete={() => {
                  if (item.kind === 'task') completeTask(item.task.id);
                  if (item.kind === 'book') item.doneToday ? recordReadingUndo(item.book.id) : recordReadingDone(item.book.id);
                  if (item.kind === 'subgoal') item.doneToday ? uncompleteSubgoalForToday(item.goal.id, item.subgoal.id) : completeSubgoalForToday(item.goal.id, item.subgoal.id);
                  if (item.kind === 'habit') toggleHabit && toggleHabit(item.habit.id, todayKey());
                }}
                onDelete={() => item.kind === 'task' && deleteTask(item.task.id)}
                onTogglePin={() => toggleTop3(item)}
                toggleHabitSubStep={toggleHabitSubStep}
                convertTaskToNote={convertTaskToNote}
                notes={notes}
                openNoteFromTask={openNoteFromTask}
                allTasks={allTasks}
                dragItem={dragItem}
                setDragItem={setDragItem}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function itemRefId(item) {
  if (item.kind === 'task') return item.task.id;
  if (item.kind === 'book') return item.book.id;
  if (item.kind === 'subgoal') return item.subgoal.id;
  return null;
}

function UnifiedItemRow({ item, projects, habits, timeBlocks, isTop3, editing, onStartEdit, onSaveEdit, onCancelEdit, onComplete, onDelete, onTogglePin, toggleHabitSubStep, convertTaskToNote, notes, openNoteFromTask, dragItem, setDragItem, allTasks }) {
  // Drag handlers — same shape for all kinds. We don't make the row draggable while editing
  // (it'd interfere with selecting text inside the editor inputs).
  // Habits aren't draggable: they have a Schedule field in HabitsView; dragging
  // them between blocks would also need a back-write of `h.blockId`, and we want
  // the inline render to stay light.
  const dragRefId =
    item.kind === 'task' ? item.task.id :
    item.kind === 'book' ? item.book.id :
    item.kind === 'subgoal' ? item.subgoal.id : null;
  const isThisDragging = dragItem && dragItem.kind === item.kind && dragItem.id === dragRefId;
  const dragProps = (editing || item.kind === 'habit') ? {} : {
    draggable: true,
    onDragStart: (e) => {
      const ref = { kind: item.kind, id: dragRefId };
      e.dataTransfer.setData('text/plain', JSON.stringify(ref));
      e.dataTransfer.effectAllowed = 'move';
      setDragItem(ref);
    },
    onDragEnd: () => setDragItem(null),
    style: {
      cursor: 'grab',
      opacity: isThisDragging ? 0.4 : 1,
    },
  };

  if (item.kind === 'task') {
    return (
      <div className="group relative" {...dragProps}>
        <TaskRow
          task={item.task}
          projects={projects}
          habits={habits}
          timeBlocks={timeBlocks}
          notes={notes}
          openNoteFromTask={openNoteFromTask}
          allTasks={allTasks}
          isTop3={!!isTop3}
          editing={editing}
          onStartEdit={onStartEdit}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          onComplete={onComplete}
          onDelete={onDelete}
          onConvertToNote={convertTaskToNote ? () => convertTaskToNote(item.task.id) : undefined}
        />
        {!editing && (
          <button
            onClick={onTogglePin}
            title={isTop3 ? 'Unpin from top 3' : 'Pin to top 3'}
            className="absolute top-2.5 right-12 p-0.5 text-ink-300 hover:text-oxblood-500 transition opacity-0 group-hover:opacity-100"
          >
            <Star className={`w-3.5 h-3.5 ${isTop3 ? 'text-oxblood-400 fill-oxblood-300' : ''}`} />
          </button>
        )}
      </div>
    );
  }

  if (item.kind === 'book') {
    const b = item.book;
    const next = b.currentPage + b.dailyGoalPages;
    return (
      <div className="group py-2.5 px-2 flex items-start gap-3 border-b border-paper-300/60" {...dragProps}>
        <button
          onClick={onComplete}
          className={`w-4 h-4 mt-1 flex-shrink-0 rounded-[2px] border flex items-center justify-center transition ${item.doneToday ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500'} text-transparent hover:text-paper`}
        >
          <Check className="w-2.5 h-2.5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className={`text-[15px] leading-snug flex items-baseline gap-2 flex-wrap ${item.doneToday ? 'text-ink-300 line-through' : 'text-ink'}`}>
            <BookOpen className="w-3.5 h-3.5 text-oxblood-400 flex-shrink-0" />
            <span>Read <span className="font-mono text-[13px]">{b.dailyGoalPages}</span> pages</span>
            <span className="text-ink-300">·</span>
            <span className="font-display italic truncate">{b.title}</span>
          </div>
          <div className="font-mono text-[10px] text-ink-300 tracking-[.05em] mt-0.5 tabular-nums">
            page {b.currentPage} → {b.totalPages ? Math.min(next, b.totalPages) : next}
          </div>
        </div>
        <button onClick={onTogglePin} className="p-0.5 text-ink-300 hover:text-oxblood-500 transition opacity-0 group-hover:opacity-100">
          <Star className={`w-3.5 h-3.5 ${isTop3 ? 'text-oxblood-400 fill-oxblood-300' : ''}`} />
        </button>
      </div>
    );
  }

  if (item.kind === 'habit') {
    return (
      <HabitItemRow item={item} onComplete={onComplete} toggleHabitSubStep={toggleHabitSubStep} />
    );
  }

  if (item.kind === 'subgoal') {
    const g = item.goal;
    const s = item.subgoal;
    return (
      <div className="group py-2.5 px-2 flex items-start gap-3 border-b border-paper-300/60" {...dragProps}>
        <button
          onClick={onComplete}
          className={`w-4 h-4 mt-1 flex-shrink-0 rounded-[2px] border flex items-center justify-center transition ${item.doneToday ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500'} text-transparent hover:text-paper`}
        >
          <Check className="w-2.5 h-2.5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className={`text-[15px] leading-snug flex items-baseline gap-2 flex-wrap ${item.doneToday ? 'text-ink-300 line-through' : 'text-ink'}`}>
            <GraduationCap className="w-3.5 h-3.5 text-oxblood-400 flex-shrink-0" />
            <span>{s.title}</span>
          </div>
          <div className="font-display italic text-[12px] text-ink-300 mt-0.5 truncate">
            from goal: {g.title}
          </div>
        </div>
        <button onClick={onTogglePin} className="p-0.5 text-ink-300 hover:text-oxblood-500 transition opacity-0 group-hover:opacity-100">
          <Star className={`w-3.5 h-3.5 ${isTop3 ? 'text-oxblood-400 fill-oxblood-300' : ''}`} />
        </button>
      </div>
    );
  }

  return null;
}

// Routine row inside a time block. Shows progress when sub-steps exist and
// expands inline to let the user tick each step without leaving the Do view.
function HabitItemRow({ item, onComplete, toggleHabitSubStep }) {
  const [open, setOpen] = useState(false);
  const h = item.habit;
  const today = todayKey();
  const subProgress = getHabitSubProgress(h, today);
  const hasSubs = subProgress.total > 0;
  const isDone = !!item.doneToday;
  const completion = h.completions?.[today];
  const subStepDone = (id) => {
    if (completion === true) return true;
    if (!completion) return false;
    return !!completion.subSteps?.[id];
  };

  return (
    <div className="group py-2.5 px-2 border-b border-paper-300/60">
      <div className="flex items-start gap-3">
        <button
          onClick={onComplete}
          className={`w-4 h-4 mt-1 flex-shrink-0 rounded-[2px] border flex items-center justify-center transition ${isDone ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500'} text-transparent hover:text-paper`}
          title={hasSubs ? (isDone ? 'Untick the routine' : 'Tick every step') : (isDone ? 'Mark not done' : 'Mark done')}
        >
          <Check className="w-2.5 h-2.5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className={`text-[15px] leading-snug flex items-baseline gap-2 flex-wrap ${isDone ? 'text-ink-300 line-through' : 'text-ink'}`}>
            <Repeat className="w-3.5 h-3.5 text-oxblood-400 flex-shrink-0" />
            <span className="font-display italic">{h.name}</span>
            {hasSubs && (
              <button
                onClick={() => setOpen((v) => !v)}
                className="font-mono not-italic text-[10px] text-ink-300 hover:text-oxblood-500 tabular-nums transition flex items-center gap-1"
                title="Show / hide sub-steps"
              >
                <ListChecks className="w-3 h-3" />
                {subProgress.done}/{subProgress.total}
                {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
            )}
          </div>
          {h.purpose && !open && (
            <div className="font-display italic text-[11px] text-ink-300 mt-0.5 truncate">{h.purpose}</div>
          )}
        </div>
      </div>
      {hasSubs && open && (
        <div className="mt-2 ml-7 space-y-0.5">
          {h.subSteps.map((s) => {
            const sd = subStepDone(s.id);
            return (
              <button
                key={s.id}
                onClick={() => toggleHabitSubStep && toggleHabitSubStep(h.id, s.id, today)}
                className="flex items-center gap-2 w-full text-left py-0.5 group/sub"
              >
                <span className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center transition ${sd ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 text-transparent group-hover/sub:border-oxblood-500'}`}>
                  <Check className="w-2 h-2" />
                </span>
                <span className={`text-[12px] ${sd ? 'text-ink-300 line-through' : 'text-ink'}`}>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Top 3 row — numbered intention with serif italic
function Top3Row({ item, index, onUnpin, onCompleteTask, onToggleReading, onToggleSubgoal }) {
  const label =
    item.kind === 'task'    ? item.task.text :
    item.kind === 'book'    ? <>Read <span className="font-mono text-[13px]">{item.book.dailyGoalPages}</span> pages of <em>{item.book.title}</em></> :
    item.kind === 'subgoal' ? item.subgoal.title :
    '';
  const icon =
    item.kind === 'book'    ? <BookOpen className="w-3.5 h-3.5 text-oxblood-400" /> :
    item.kind === 'subgoal' ? <GraduationCap className="w-3.5 h-3.5 text-oxblood-400" /> :
    null;
  const isDone = item.doneToday || item.task?.status === 'done';
  const num = String(index).padStart(2, '0');

  return (
    <li className="group flex items-start gap-3 py-3 border-b border-paper-300/60 last:border-b-0">
      <div className="font-display italic font-semibold text-oxblood-500 text-[20px] leading-none w-7 flex-shrink-0">
        {num}.
      </div>
      <button
        onClick={() => {
          if (item.kind === 'task') onCompleteTask();
          else if (item.kind === 'book') onToggleReading();
          else if (item.kind === 'subgoal') onToggleSubgoal();
        }}
        className={`w-4 h-4 mt-0.5 flex-shrink-0 rounded-[2px] border flex items-center justify-center transition ${isDone ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500'} text-transparent hover:text-paper`}
      >
        <Check className="w-2.5 h-2.5" />
      </button>
      <div className="flex-1 min-w-0">
        <div className={`text-[16px] leading-snug flex items-baseline gap-2 flex-wrap ${isDone ? 'text-ink-300 line-through' : 'text-ink'}`}>
          {icon}
          <span>{label}</span>
        </div>
      </div>
      <button onClick={onUnpin} title="Unpin" className="p-0.5 text-oxblood-400 hover:text-oxblood-500 opacity-60 group-hover:opacity-100 transition">
        <Star className="w-3.5 h-3.5 fill-oxblood-300" />
      </button>
    </li>
  );
}

// Summary line above time blocks showing planned + realistic for today.
// Hidden when there's no estimate data yet (no noise for new users).
function DayPlannedSummary({ todayTasks, tasks }) {
  const planned = (todayTasks || []).reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
  const spent = (todayTasks || []).reduce((s, t) => s + getActualMinutes(t), 0);
  const calib = useMemo(() => getCalibration(tasks), [tasks]);
  if (planned === 0 && spent === 0) return null;
  const realistic = planned && calib ? realisticMinutes(planned, calib) : null;
  return (
    <div className="font-display italic text-[12px] text-ink-300 mb-3 flex items-center gap-2 flex-wrap">
      {planned > 0 && (
        <span>
          planned: <span className="font-mono not-italic text-ink-500 tabular-nums">{fmtMins(planned)}</span>
        </span>
      )}
      {realistic && realistic !== planned && (
        <span className="text-oxblood-500">
          · realistic ≈ <span className="font-mono not-italic tabular-nums">{fmtMins(realistic)}</span>
        </span>
      )}
      {spent > 0 && (
        <span>
          · focused so far: <span className="font-mono not-italic text-ink-500 tabular-nums">{fmtMins(spent)}</span>
        </span>
      )}
    </div>
  );
}

// Quick estimate-picker row: preset chips (5/15/30/45/60/90m) + custom input.
// Shows a calibration hint when there's enough history.
const ESTIMATE_PRESETS = [5, 15, 30, 45, 60, 90];
function EstimatePickerRow({ value, onChange, tasks }) {
  const [showCustom, setShowCustom] = useState(false);
  const [customStr, setCustomStr] = useState('');
  const calib = useMemo(() => getCalibration(tasks), [tasks]);

  const apply = (n) => {
    if (value === n) onChange(null); // tap-again to clear
    else onChange(n);
  };
  const submitCustom = () => {
    const n = parseInt(customStr, 10);
    if (!Number.isNaN(n) && n > 0) {
      onChange(n);
      setCustomStr('');
      setShowCustom(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="eyebrow not-italic mr-1">est.</span>
      {ESTIMATE_PRESETS.map((n) => (
        <button
          key={n}
          onClick={() => apply(n)}
          className={`px-2 py-0.5 text-[11px] font-mono rounded-full transition ${
            value === n
              ? 'bg-oxblood-500 text-paper'
              : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'
          }`}
        >
          {n < 60 ? `${n}m` : n % 60 === 0 ? `${n / 60}h` : `${Math.floor(n / 60)}h${n % 60}m`}
        </button>
      ))}
      {!showCustom ? (
        <button
          onClick={() => setShowCustom(true)}
          className="px-2 py-0.5 text-[11px] font-display italic text-ink-300 hover:text-ink transition"
        >
          custom
        </button>
      ) : (
        <span className="inline-flex items-center gap-1">
          <input
            type="number" min="1" autoFocus
            value={customStr}
            onChange={(e) => setCustomStr(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submitCustom(); if (e.key === 'Escape') { setShowCustom(false); setCustomStr(''); } }}
            placeholder="min"
            className="w-14 px-1.5 py-0.5 text-[11px] font-mono bg-transparent border border-paper-400 rounded-notebook outline-none focus:border-ink text-ink tabular-nums"
          />
          <button onClick={submitCustom} className="text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600">ok</button>
        </span>
      )}
      {value != null && (
        <span className="font-display italic text-[11px] text-ink-300 ml-1">
          = {fmtMins(value)}
          {calib && calib.direction !== 'accurate' && (
            <span className="ml-1 text-oxblood-500" title={`Based on your last ${calib.count} finished tasks, you usually run ${Math.round(calib.median * 100)}% of estimate.`}>
              · realistic ≈ {fmtMins(realisticMinutes(value, calib))}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

// Collapsible "Later" section — items the user explicitly deferred. Collapsed by
// default to stay out of the way; one click expands. Each row has bring-back and
// delete actions.
function LaterSection({ laterTasks, updateTask, deleteTask, notes, openNoteFromTask }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button
        onClick={() => setOpen(!open)}
        className="font-display italic text-[20px] text-ink hover:text-ink-500 transition flex items-center gap-2 mb-2"
      >
        <Clock className="w-4 h-4 text-ink-300" />
        For later <span className="text-ink-300">({laterTasks.length})</span>
        {open ? <ChevronDown className="w-3.5 h-3.5 text-ink-300" /> : <ChevronRight className="w-3.5 h-3.5 text-ink-300" />}
      </button>
      {open && (
        <div>
          {laterTasks.map((t) => {
            const linkedNote = t.noteId ? notes?.find((n) => n.id === t.noteId) : null;
            return (
              <div key={t.id} className="group py-2 border-b border-paper-300/60 flex items-center gap-3">
                <span className="flex-1 min-w-0">
                  <span className="text-[14px] text-ink-500 italic">{t.text}</span>
                  {linkedNote && (
                    <button
                      onClick={() => openNoteFromTask?.(linkedNote.id)}
                      className="ml-2 inline-flex items-center gap-1 font-display italic text-[11px] text-oxblood-500 hover:text-oxblood-600 transition"
                      title="Open the linked note"
                    >
                      <FileText className="w-2.5 h-2.5" />
                      {linkedNote.title || 'untitled note'}
                    </button>
                  )}
                </span>
                <button
                  onClick={() => updateTask(t.id, { status: 'today', blockId: null })}
                  className="font-display italic text-[12px] text-oxblood-500 hover:text-oxblood-600 opacity-0 group-hover:opacity-100 transition"
                >
                  bring to today
                </button>
                <button
                  onClick={() => { if (confirm(`Delete "${t.text}"?`)) deleteTask(t.id); }}
                  className="text-ink-300 hover:text-oxblood-500 opacity-0 group-hover:opacity-100 transition"
                  title="Delete"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
