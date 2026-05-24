import { useEffect, useState } from 'react';
import { Folder, Plus, ChevronLeft, ChevronRight, Edit2, Trash2, Check } from 'lucide-react';
import TaskEditor from '../components/TaskEditor';
import { formatTimeShort } from '../lib/helpers';

function Stat({ label, value, color }) {
  return (
    <div className="text-center">
      <div className={`text-[18px] font-mono tabular-nums ${color}`}>{value}</div>
      <div className="eyebrow">{label}</div>
    </div>
  );
}

function ProjectTaskRow({ task, onClick, onToggleStatus }) {
  const isDone = task.status === 'done';
  const statusColors = {
    inbox:  'bg-paper-200 text-ink-500',
    today:  'bg-oxblood-50 text-oxblood-500',
    later:  'bg-paper-200 text-ink-500 italic',
    done:   'bg-paper-200 text-oxblood-400',
  };
  return (
    <div className="group py-2 border-b border-paper-300/60">
      <div className="px-2 flex items-center gap-3">
        <button
          onClick={(e) => { e.stopPropagation(); onToggleStatus(isDone ? 'today' : 'done'); }}
          className={`w-5 h-5 rounded-[2px] border flex items-center justify-center flex-shrink-0 transition ${isDone ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500 text-transparent hover:text-paper'}`}
        >
          <Check className="w-3 h-3" />
        </button>
        <button onClick={onClick} className="flex-1 min-w-0 text-left">
          <div className={`text-[14px] flex items-center gap-2 flex-wrap ${isDone ? 'text-ink-300 line-through' : 'text-ink'}`}>
            {task.scheduledTime && <span className="font-mono text-[11px] text-oxblood-500 tabular-nums">{formatTimeShort(task.scheduledTime)}</span>}
            <span>{task.text}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${statusColors[task.status]}`}>{task.status}</span>
            {task.priority && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-display italic ${task.priority === 'high' ? 'bg-oxblood-50 text-oxblood-500' : 'bg-paper-200 text-ink-500'}`}>{task.priority}</span>}
          </div>
        </button>
        <Edit2 className="w-3 h-3 text-ink-300 opacity-0 group-hover:opacity-100 transition" />
      </div>
    </div>
  );
}

function ProjectDetail({ project, tasks, onBack, editing, setEditing, updateProject, deleteProject, addTask, updateTask, deleteTask, allProjects, timeBlocks }) {
  const [filter, setFilter] = useState('active');
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskInput, setTaskInput] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);

  const [editName, setEditName] = useState(project.name);
  const [editEmoji, setEditEmoji] = useState(project.emoji);
  const [editDesc, setEditDesc] = useState(project.description || '');

  useEffect(() => {
    setEditName(project.name); setEditEmoji(project.emoji); setEditDesc(project.description || '');
  }, [project.id]);

  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const byStatus = {
    inbox: projectTasks.filter((t) => t.status === 'inbox'),
    today: projectTasks.filter((t) => t.status === 'today'),
    later: projectTasks.filter((t) => t.status === 'later'),
    done:  projectTasks.filter((t) => t.status === 'done'),
  };
  const filterMap = {
    all: projectTasks,
    active: [...byStatus.today, ...byStatus.inbox, ...byStatus.later],
    inbox: byStatus.inbox, today: byStatus.today, later: byStatus.later, done: byStatus.done,
  };
  const filtered = filterMap[filter] || projectTasks;

  const handleAddTask = () => {
    if (!taskInput.trim()) return;
    addTask(taskInput, { status: 'inbox' });
    setTaskInput('');
    setShowAddTask(false);
  };

  const saveProject = () => {
    if (!editName.trim()) return;
    updateProject(project.id, { name: editName.trim(), emoji: editEmoji || '📁', description: editDesc.trim() });
    setEditing(false);
  };

  const inputClass = "px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm";

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="font-display italic text-[13px] text-ink-500 hover:text-ink flex items-center gap-1">
        <ChevronLeft className="w-3.5 h-3.5" /> back to projects
      </button>

      {editing ? (
        <div className="pn-card p-4 space-y-2">
          <div className="flex gap-2">
            <input type="text" maxLength={2} value={editEmoji} onChange={(e) => setEditEmoji(e.target.value)} className={`${inputClass} w-14 text-center`} />
            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className={`${inputClass} flex-1 font-display italic text-[18px]`} />
          </div>
          <textarea placeholder="Description" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} className={`${inputClass} w-full font-body italic resize-none`} />
          <div className="flex gap-2 pt-2">
            <button onClick={saveProject} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
            <button onClick={() => setEditing(false)} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
            <button onClick={deleteProject} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        </div>
      ) : (
        <div className="group">
          <div className="flex items-start gap-3">
            <span className="text-3xl flex-shrink-0">{project.emoji}</span>
            <div className="flex-1 min-w-0">
              <h1 className="font-display italic text-[28px] text-ink">{project.name}</h1>
              {project.description && <div className="text-[13px] text-ink-500 mt-1 italic">{project.description}</div>}
            </div>
            <button onClick={() => setEditing(true)} className="p-1.5 text-ink-300 hover:text-ink transition opacity-0 group-hover:opacity-100">
              <Edit2 className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 pt-4 border-t border-paper-400">
            <Stat label="Inbox" value={byStatus.inbox.length} color="text-ink-500" />
            <Stat label="Today" value={byStatus.today.length} color="text-oxblood-500" />
            <Stat label="Later" value={byStatus.later.length} color="text-ink-500" />
            <Stat label="Done" value={byStatus.done.length} color="text-oxblood-400" />
          </div>
        </div>
      )}

      {showAddTask ? (
        <div className="pn-card p-3">
          <input type="text" autoFocus placeholder="New task in this project" value={taskInput} onChange={(e) => setTaskInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTask()} className={`${inputClass} w-full`} />
          <div className="flex gap-2 mt-2">
            <button onClick={handleAddTask} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Add</button>
            <button onClick={() => { setShowAddTask(false); setTaskInput(''); }} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowAddTask(true)} className="w-full border border-dashed border-paper-400 hover:border-oxblood-500 rounded-notebook py-2 text-[13px] text-ink-500 hover:text-oxblood-500 transition font-display italic flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> add task to this project
        </button>
      )}

      <div className="flex gap-1 overflow-x-auto pb-1">
        {[
          { id: 'active', label: 'Active' },
          { id: 'today', label: `Today (${byStatus.today.length})` },
          { id: 'inbox', label: `Inbox (${byStatus.inbox.length})` },
          { id: 'later', label: `Later (${byStatus.later.length})` },
          { id: 'done', label: `Done (${byStatus.done.length})` },
          { id: 'all', label: 'All' },
        ].map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1 rounded-notebook text-[12px] font-display italic whitespace-nowrap transition ${filter === f.id ? 'bg-oxblood-500 text-paper' : 'text-ink-500 hover:text-ink border border-paper-400'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center text-[13px] text-ink-300 italic py-4">
          No tasks here. {filter === 'done' ? "Get to it." : "Add one above."}
        </div>
      ) : (
        <div>
          {filtered.map((t) => {
            if (editingTaskId === t.id) {
              return (
                <TaskEditor key={t.id} task={t} projects={allProjects} timeBlocks={timeBlocks} statusEditable
                  onSave={(patch) => { updateTask(t.id, patch); setEditingTaskId(null); }}
                  onCancel={() => setEditingTaskId(null)}
                  onDelete={() => { deleteTask(t.id); setEditingTaskId(null); }} />
              );
            }
            return (
              <ProjectTaskRow key={t.id} task={t}
                onClick={() => setEditingTaskId(t.id)}
                onToggleStatus={(s) => updateTask(t.id, { status: s, completedAt: s === 'done' ? Date.now() : null })} />
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ProjectsView({ projects, tasks, openProjectId, setOpenProjectId, addProject, updateProject, deleteProject, addTask, updateTask, deleteTask, timeBlocks }) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [description, setDescription] = useState('');
  const [editingProject, setEditingProject] = useState(false);

  const openProject = openProjectId ? projects.find((p) => p.id === openProjectId) : null;

  const handleAdd = () => {
    if (!name.trim()) return;
    addProject(name, description, emoji);
    setName(''); setEmoji(''); setDescription('');
    setShowAdd(false);
  };

  if (openProject) {
    return (
      <ProjectDetail project={openProject} tasks={tasks}
        onBack={() => { setOpenProjectId(null); setEditingProject(false); }}
        editing={editingProject} setEditing={setEditingProject}
        updateProject={updateProject}
        deleteProject={() => { if (confirm(`Delete "${openProject.name}"? Tasks will be unassigned but kept.`)) { deleteProject(openProject.id); setOpenProjectId(null); } }}
        addTask={(text, opts) => addTask(text, { ...opts, projectId: openProject.id })}
        updateTask={updateTask} deleteTask={deleteTask}
        allProjects={projects} timeBlocks={timeBlocks} />
    );
  }

  const inputClass = "px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm";

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <Folder className="w-5 h-5 text-oxblood-500" /> Projects
        </h1>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> New project
          </button>
        )}
      </div>

      {showAdd && (
        <div className="pn-card p-4 space-y-2">
          <div className="flex gap-2">
            <input type="text" maxLength={2} placeholder="📁" value={emoji} onChange={(e) => setEmoji(e.target.value)} className={`${inputClass} w-14 text-center`} />
            <input type="text" autoFocus placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} flex-1 font-display italic text-[16px]`} />
          </div>
          <textarea placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={`${inputClass} w-full font-body italic resize-none`} />
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Create</button>
            <button onClick={() => { setShowAdd(false); setName(''); setEmoji(''); setDescription(''); }} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
          </div>
        </div>
      )}

      {projects.length === 0 && !showAdd ? (
        <div className="pn-card px-6 py-8 text-center">
          <Folder className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[15px] text-ink mt-2">No projects yet.</p>
          <p className="text-[12px] text-ink-300 mt-1 italic">Group related tasks together. Track progress per project.</p>
        </div>
      ) : (
        <div>
          {projects.map((p) => {
            const projectTasks = tasks.filter((t) => t.projectId === p.id);
            const done = projectTasks.filter((t) => t.status === 'done').length;
            const total = projectTasks.length;
            const pct = total > 0 ? done / total : 0;
            return (
              <button key={p.id} onClick={() => setOpenProjectId(p.id)} className="w-full text-left py-4 border-b border-paper-400 transition group">
                <div className="flex items-center gap-3">
                  <span className="text-2xl flex-shrink-0">{p.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-display italic text-[18px] text-ink truncate">{p.name}</div>
                    {p.description && <div className="text-[12px] text-ink-500 mt-0.5 line-clamp-1 italic">{p.description}</div>}
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-300 group-hover:text-ink flex-shrink-0" />
                </div>
                {total > 0 && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-[11px] text-ink-500 mb-1 font-mono tabular-nums">
                      <span>{done} of {total} done</span>
                      <span>{Math.round(pct * 100)}%</span>
                    </div>
                    <div className="h-px bg-paper-400 relative overflow-hidden">
                      <div className="absolute top-0 left-0 h-px bg-oxblood-500" style={{ width: `${pct * 100}%` }} />
                    </div>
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
