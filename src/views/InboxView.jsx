import { useState } from 'react';
import { Inbox, Clock, Sun, Check, Edit2, X, ChevronLeft } from 'lucide-react';
import TaskEditor from '../components/TaskEditor';

export default function InboxView({ inboxTasks, laterTasks, projects, timeBlocks, addTask, updateTask, deleteTask }) {
  const [input, setInput] = useState('');
  const [showLater, setShowLater] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);

  const handleAdd = (e) => {
    if (e.key !== 'Enter') return;
    if (!input.trim()) return;
    addTask(input, 'inbox');
    setInput('');
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3 mb-3">
          <Inbox className="w-5 h-5 text-oxblood-500" /> Brain dump
        </h1>
        <p className="text-[13px] text-ink-500 italic mb-4">No judgment. Just write the thing down and forget it.</p>
        <div className="relative">
          <div className="absolute left-1 top-2.5 text-oxblood-400 text-sm">✎</div>
          <input
            type="text" autoFocus placeholder="dump it. press enter."
            value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleAdd}
            className="w-full pl-7 pb-2 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic text-[16px] font-body"
            style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
          />
        </div>
      </div>

      {inboxTasks.length === 0 ? (
        <div className="pn-card px-6 py-8 text-center">
          <Inbox className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[15px] text-ink mt-2">Inbox is empty.</p>
          <p className="text-[12px] text-ink-300 mt-1 italic">Anything floating in your head? Drop it here.</p>
        </div>
      ) : (
        <div>
          {inboxTasks.map((t) => {
            if (editingTaskId === t.id) {
              return (
                <TaskEditor
                  key={t.id} task={t} projects={projects} timeBlocks={timeBlocks} statusEditable
                  onSave={(patch) => { updateTask(t.id, patch); setEditingTaskId(null); }}
                  onCancel={() => setEditingTaskId(null)}
                  onDelete={() => { deleteTask(t.id); setEditingTaskId(null); }}
                />
              );
            }
            const project = t.projectId ? projects.find((p) => p.id === t.projectId) : null;
            return (
              <div key={t.id} className="group py-4 border-b border-paper-300/60">
                <div className="text-[15px] text-ink">{t.text}</div>
                {project && (
                  <div className="mt-1 font-display italic text-[12px] text-ink-300">
                    {project.emoji} {project.name}
                  </div>
                )}
                <div className="flex gap-2 mt-3 pt-2 text-[12px] font-display italic">
                  <button onClick={() => updateTask(t.id, { status: 'today' })} className="flex items-center gap-1 text-oxblood-500 hover:text-oxblood-600">
                    <Sun className="w-3 h-3" /> today
                  </button>
                  <button onClick={() => updateTask(t.id, { status: 'later' })} className="flex items-center gap-1 text-ink-500 hover:text-ink">
                    <Clock className="w-3 h-3" /> later
                  </button>
                  <button onClick={() => updateTask(t.id, { status: 'done', completedAt: Date.now() })} className="flex items-center gap-1 text-ink-500 hover:text-oxblood-500">
                    <Check className="w-3 h-3" /> done
                  </button>
                  <button onClick={() => setEditingTaskId(t.id)} className="ml-auto text-ink-300 hover:text-ink"><Edit2 className="w-3 h-3" /></button>
                  <button onClick={() => deleteTask(t.id)} className="text-ink-300 hover:text-oxblood-500"><X className="w-3 h-3" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {laterTasks.length > 0 && (
        <div>
          <button onClick={() => setShowLater(!showLater)} className="font-display italic text-[18px] text-ink hover:text-ink-500 transition flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-ink-300" /> For later <span className="text-ink-300">({laterTasks.length})</span>
            <ChevronLeft className={`w-3.5 h-3.5 text-ink-300 transition ${showLater ? '-rotate-90' : 'rotate-180'}`} />
          </button>
          {showLater && (
            <div>
              {laterTasks.map((t) => (
                <div key={t.id} className="py-2 border-b border-paper-300/60 flex items-center gap-3">
                  <span className="flex-1 text-[14px] text-ink-500 italic">{t.text}</span>
                  <button onClick={() => updateTask(t.id, { status: 'inbox' })} className="font-display italic text-[12px] text-oxblood-500 hover:text-oxblood-600">bring back</button>
                  <button onClick={() => deleteTask(t.id)} className="text-ink-300 hover:text-oxblood-500"><X className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
