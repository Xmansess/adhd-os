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

  const inputClass = "w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm";

  return (
    <div className="pn-card p-4 space-y-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
      <input
        type="text" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Task"
        className={`${inputClass} text-[15px]`}
      />
      <div className="flex gap-2 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-transparent border border-paper-400 rounded-notebook flex-1 min-w-[140px]">
          <CalendarClock className="w-3.5 h-3.5 text-ink-300" />
          <input
            type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)}
            className="flex-1 bg-transparent outline-none text-ink text-sm tabular-nums font-mono"
          />
          {scheduledTime && (
            <button onClick={() => setScheduledTime('')} className="text-ink-300 hover:text-ink"><X className="w-3 h-3" /></button>
          )}
        </div>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className={`${inputClass} max-w-[140px]`}>
          <option value="">No priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      {timeBlocks.length > 0 && (
        <select value={blockId} onChange={(e) => setBlockId(e.target.value)} className={inputClass}>
          <option value="">Unassigned block</option>
          {timeBlocks.map((b) => (
            <option key={b.id} value={b.id}>{b.label} · {b.start}–{b.end}</option>
          ))}
        </select>
      )}
      <select value={projectId || ''} onChange={(e) => setProjectId(e.target.value || null)} className={inputClass}>
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>
        ))}
      </select>
      {statusEditable && (
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
          <option value="inbox">Inbox</option>
          <option value="today">Today</option>
          <option value="later">Later</option>
          <option value="done">Done</option>
        </select>
      )}
      <div className="flex gap-2">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
