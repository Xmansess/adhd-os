import { useState } from 'react';
import { CalendarClock, X, Trash2 } from 'lucide-react';

export default function TaskEditor({ task, projects, timeBlocks = [], onSave, onCancel, onDelete, statusEditable = false }) {
  const [text, setText] = useState(task.text);
  const [scheduledTime, setScheduledTime] = useState(task.scheduledTime || '');
  const [projectId, setProjectId] = useState(task.projectId || null);
  const [priority, setPriority] = useState(task.priority || '');
  const [status, setStatus] = useState(task.status);
  const [blockId, setBlockId] = useState(task.blockId || '');

  const save = () => {
    if (!text.trim()) return;
    const patch = {
      text: text.trim(),
      scheduledTime: scheduledTime || null,
      projectId,
      priority: priority || null,
      blockId: blockId || null,
    };
    if (statusEditable) patch.status = status;
    onSave(patch);
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4 space-y-3">
      <input
        type="text"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Task"
        className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800"
      />
      <div className="flex gap-2 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-2 bg-stone-50 rounded-lg flex-1 min-w-[140px]">
          <CalendarClock className="w-4 h-4 text-stone-400" />
          <input
            type="time"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className="flex-1 bg-transparent outline-none text-stone-800 text-sm tabular-nums"
          />
          {scheduledTime && (
            <button onClick={() => setScheduledTime('')} className="text-stone-400 hover:text-stone-600">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm"
        >
          <option value="">No priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      {timeBlocks.length > 0 && (
        <select
          value={blockId}
          onChange={(e) => setBlockId(e.target.value)}
          className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm"
        >
          <option value="">Unassigned block</option>
          {timeBlocks.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label} · {b.start}–{b.end}
            </option>
          ))}
        </select>
      )}
      <select
        value={projectId || ''}
        onChange={(e) => setProjectId(e.target.value || null)}
        className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm"
      >
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.emoji} {p.name}
          </option>
        ))}
      </select>
      {statusEditable && (
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm"
        >
          <option value="inbox">Inbox</option>
          <option value="today">Today</option>
          <option value="later">Later</option>
          <option value="done">Done</option>
        </select>
      )}
      <div className="flex gap-2">
        <button onClick={save} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">
          Save
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">
          Cancel
        </button>
        <button onClick={onDelete} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
