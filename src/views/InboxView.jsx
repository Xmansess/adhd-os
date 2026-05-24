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
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-3 flex items-center gap-2">
          <Inbox className="w-4 h-4" /> Brain dump
        </h2>
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4">
          <input
            type="text"
            autoFocus
            placeholder="Dump it. No judgment. Just press enter."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleAdd}
            className="w-full bg-transparent outline-none text-stone-800 placeholder:text-stone-400"
          />
        </div>
      </div>

      {inboxTasks.length === 0 ? (
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <Inbox className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-500 text-sm mt-2">Inbox is empty.</p>
          <p className="text-stone-400 text-xs mt-1">Anything floating in your head? Drop it here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {inboxTasks.map((t) => {
            if (editingTaskId === t.id) {
              return (
                <TaskEditor
                  key={t.id}
                  task={t}
                  projects={projects}
                  timeBlocks={timeBlocks}
                  statusEditable
                  onSave={(patch) => { updateTask(t.id, patch); setEditingTaskId(null); }}
                  onCancel={() => setEditingTaskId(null)}
                  onDelete={() => { deleteTask(t.id); setEditingTaskId(null); }}
                />
              );
            }
            const project = t.projectId ? projects.find((p) => p.id === t.projectId) : null;
            return (
              <div key={t.id} className="group bg-white rounded-2xl border border-stone-200 p-4">
                <div className="text-stone-800">{t.text}</div>
                {project && (
                  <div className="mt-1">
                    <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded-full inline-flex items-center gap-1">
                      {project.emoji} {project.name}
                    </span>
                  </div>
                )}
                <div className="flex gap-1.5 mt-3 pt-3 border-t border-stone-100">
                  <button onClick={() => updateTask(t.id, { status: 'today' })} className="flex-1 px-2 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1"><Sun className="w-3 h-3" /> Today</button>
                  <button onClick={() => updateTask(t.id, { status: 'later' })} className="flex-1 px-2 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1"><Clock className="w-3 h-3" /> Later</button>
                  <button onClick={() => updateTask(t.id, { status: 'done', completedAt: Date.now() })} className="flex-1 px-2 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1"><Check className="w-3 h-3" /> Done</button>
                  <button onClick={() => setEditingTaskId(t.id)} title="Edit" className="px-2 py-1.5 hover:bg-stone-100 text-stone-400 hover:text-stone-700 rounded-lg transition"><Edit2 className="w-3 h-3" /></button>
                  <button onClick={() => deleteTask(t.id)} className="px-2 py-1.5 hover:bg-stone-100 text-stone-400 hover:text-stone-700 rounded-lg transition"><X className="w-3 h-3" /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {laterTasks.length > 0 && (
        <div>
          <button onClick={() => setShowLater(!showLater)} className="text-sm font-semibold uppercase tracking-wider text-stone-500 hover:text-stone-700 transition flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4" /> Later ({laterTasks.length})
            <ChevronLeft className={`w-4 h-4 transition ${showLater ? '-rotate-90' : 'rotate-180'}`} />
          </button>
          {showLater && (
            <div className="space-y-2">
              {laterTasks.map((t) => (
                <div key={t.id} className="bg-white/60 rounded-xl border border-stone-200 p-3 flex items-center gap-3">
                  <span className="flex-1 text-stone-600 text-sm">{t.text}</span>
                  <button onClick={() => updateTask(t.id, { status: 'inbox' })} className="text-xs text-orange-600 hover:text-orange-700 font-medium">Bring back</button>
                  <button onClick={() => deleteTask(t.id)} className="text-stone-400 hover:text-stone-700"><X className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
