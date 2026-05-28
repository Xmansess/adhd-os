import { Check, Edit2, Clock, Trash2, Repeat, Star, FileText, Timer } from 'lucide-react';
import { formatTimeShort } from '../lib/helpers';
import { getActualMinutes, fmtMinsTight } from '../lib/estimate';
import TaskEditor from './TaskEditor';

// Pocket Notebook task row — journal-style line, not a heavy card.
export default function TaskRow({
  task,
  highlight,
  projects,
  habits,
  timeBlocks = [],
  isTop3 = false,
  editing,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onComplete,
  onDelete,
  onMoveLater,
  onConvertToNote,
  notes = [],
  openNoteFromTask,
  allTasks = [],
}) {
  if (editing) {
    return (
      <TaskEditor
        task={task}
        projects={projects}
        timeBlocks={timeBlocks}
        allTasks={allTasks}
        onSave={onSaveEdit}
        onCancel={onCancelEdit}
        onDelete={onDelete}
      />
    );
  }
  const project = task.projectId ? projects.find((p) => p.id === task.projectId) : null;
  const fromHabit = task.fromHabitId ? habits.find((h) => h.id === task.fromHabitId) : null;
  const linkedNote = task.noteId ? notes.find((n) => n.id === task.noteId) : null;

  // Time-estimate badge state. Color reflects how the actual is tracking vs estimate.
  const estimate = task.estimatedMinutes || null;
  const actual = getActualMinutes(task);
  const hasActual = actual > 0;
  let estimateColor = 'text-ink-300';
  if (estimate && hasActual) {
    const ratio = actual / estimate;
    if (ratio <= 1) estimateColor = 'text-emerald-700';
    else if (ratio <= 1.5) estimateColor = 'text-amber-700';
    else estimateColor = 'text-oxblood-500';
  }

  return (
    <div className={`group py-2.5 px-2 flex items-start gap-3 transition border-b border-paper-300/60 ${highlight ? '' : ''}`}>
      <button
        onClick={onComplete}
        title="Mark done"
        className={`w-4 h-4 mt-1 flex-shrink-0 transition rounded-[2px] border ${highlight ? 'border-oxblood-500' : 'border-ink-500'} hover:bg-oxblood-500 hover:border-oxblood-500 hover:text-paper flex items-center justify-center text-transparent hover:text-paper`}
      >
        <Check className="w-2.5 h-2.5" />
      </button>
      <div className="flex-1 min-w-0">
        <div className={`flex items-baseline gap-2 flex-wrap text-[15px] leading-snug ${highlight ? 'text-ink font-medium' : 'text-ink'}`}>
          {isTop3 && <Star className="w-3.5 h-3.5 text-oxblood-400 fill-oxblood-300 flex-shrink-0" />}
          {task.scheduledTime && (
            <span className="font-mono text-[11px] text-oxblood-500 tabular-nums">{formatTimeShort(task.scheduledTime)}</span>
          )}
          <span>{task.text}</span>
        </div>
        {(project || fromHabit || task.priority || linkedNote || estimate || hasActual) && (
          <div className="flex items-center gap-2 mt-1 font-display italic text-[12px] text-ink-300 flex-wrap">
            {project && <span className="flex items-center gap-1">{project.emoji} {project.name}</span>}
            {fromHabit && <span className="flex items-center gap-1"><Repeat className="w-2.5 h-2.5" /> habit</span>}
            {linkedNote && (
              <button
                onClick={(e) => { e.stopPropagation(); openNoteFromTask?.(linkedNote.id); }}
                className="flex items-center gap-1 text-oxblood-500 hover:text-oxblood-600 transition not-italic"
                title="Open the note this task came from"
              >
                <FileText className="w-2.5 h-2.5" />
                <span className="italic">{linkedNote.title || 'untitled note'}</span>
              </button>
            )}
            {(estimate || hasActual) && (
              <span
                className={`flex items-center gap-1 font-mono not-italic ${estimateColor}`}
                title={estimate && hasActual ? `Estimated ${fmtMinsTight(estimate)}, focused ${fmtMinsTight(actual)} so far` : estimate ? `Estimated ${fmtMinsTight(estimate)}` : `Focused ${fmtMinsTight(actual)}`}
              >
                <Timer className="w-2.5 h-2.5" />
                {estimate && hasActual && `${fmtMinsTight(actual)} / ${fmtMinsTight(estimate)}`}
                {estimate && !hasActual && `~${fmtMinsTight(estimate)}`}
                {!estimate && hasActual && fmtMinsTight(actual)}
              </span>
            )}
            {task.priority && <span>· {task.priority}</span>}
          </div>
        )}
      </div>
      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition">
        <button onClick={onStartEdit} title="Edit" className="p-1 text-ink-300 hover:text-ink transition"><Edit2 className="w-3 h-3" /></button>
        {onMoveLater && (
          <button onClick={onMoveLater} title="Later" className="p-1 text-ink-300 hover:text-ink transition"><Clock className="w-3 h-3" /></button>
        )}
        {onConvertToNote && (
          <button onClick={onConvertToNote} title="Turn into a note" className="p-1 text-ink-300 hover:text-oxblood-500 transition"><FileText className="w-3 h-3" /></button>
        )}
        <button onClick={onDelete} title="Delete" className="p-1 text-ink-300 hover:text-oxblood-500 transition"><Trash2 className="w-3 h-3" /></button>
      </div>
    </div>
  );
}
