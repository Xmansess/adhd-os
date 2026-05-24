import { Check, Edit2, Clock, Trash2, Repeat, Star } from 'lucide-react';
import { formatTimeShort } from '../lib/helpers';
import TaskEditor from './TaskEditor';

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
}) {
  if (editing) {
    return (
      <TaskEditor
        task={task}
        projects={projects}
        timeBlocks={timeBlocks}
        onSave={onSaveEdit}
        onCancel={onCancelEdit}
        onDelete={onDelete}
      />
    );
  }
  const project = task.projectId ? projects.find((p) => p.id === task.projectId) : null;
  const fromHabit = task.fromHabitId ? habits.find((h) => h.id === task.fromHabitId) : null;
  return (
    <div className={`group bg-white rounded-2xl border ${highlight ? 'border-orange-200 shadow-sm ring-1 ring-orange-100' : 'border-stone-200'} p-4 flex items-center gap-3 transition`}>
      <button
        onClick={onComplete}
        className={`w-6 h-6 rounded-full border-2 ${highlight ? 'border-orange-400' : 'border-stone-300'} hover:bg-emerald-500 hover:border-emerald-500 flex items-center justify-center flex-shrink-0 transition group/btn`}
      >
        <Check className="w-3.5 h-3.5 text-white opacity-0 group-hover/btn:opacity-100 transition" />
      </button>
      <div className="flex-1 min-w-0">
        <div className={`${highlight ? 'text-stone-900 font-medium' : 'text-stone-700'} flex items-center gap-2 flex-wrap`}>
          {isTop3 && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 flex-shrink-0" />}
          {task.scheduledTime && (
            <span className="text-xs font-semibold text-orange-600 tabular-nums">{formatTimeShort(task.scheduledTime)}</span>
          )}
          <span>{task.text}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          {project && (
            <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded-full inline-flex items-center gap-1">
              {project.emoji} {project.name}
            </span>
          )}
          {fromHabit && (
            <span className="text-[10px] bg-orange-50 text-orange-700 px-1.5 py-0.5 rounded-full inline-flex items-center gap-1">
              <Repeat className="w-2.5 h-2.5" /> habit
            </span>
          )}
          {task.priority && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${task.priority === 'high' ? 'bg-rose-100 text-rose-700' : task.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-stone-100 text-stone-500'}`}>
              {task.priority}
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
        <button onClick={onStartEdit} title="Edit" className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        {onMoveLater && (
          <button onClick={onMoveLater} title="Later" className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition">
            <Clock className="w-3.5 h-3.5" />
          </button>
        )}
        <button onClick={onDelete} title="Delete" className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
