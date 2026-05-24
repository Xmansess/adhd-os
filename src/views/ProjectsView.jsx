import { useEffect, useState } from 'react';
import { Folder, Plus, ChevronLeft, ChevronRight, Edit2, Trash2, Check } from 'lucide-react';
import TaskEditor from '../components/TaskEditor';
import { formatTimeShort } from '../lib/helpers';

function Stat({ label, value, color }) {
  return (
    <div className="text-center">
      <div className={`text-lg font-semibold tabular-nums ${color}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-stone-400">{label}</div>
    </div>
  );
}

function ProjectTaskRow({ task, onClick, onToggleStatus }) {
  const isDone = task.status === 'done';
  const statusColors = {
    inbox: 'bg-stone-100 text-stone-600',
    today: 'bg-orange-100 text-orange-700',
    later: 'bg-amber-50 text-amber-700',
    done: 'bg-emerald-100 text-emerald-700',
  };
  return (
    <div className="group bg-white rounded-2xl border border-stone-200 hover:border-stone-300 hover:shadow-sm transition">
      <div className="p-3 flex items-center gap-3">
        <button onClick={(e) => { e.stopPropagation(); onToggleStatus(isDone ? 'today' : 'done'); }} className={`w-6 h-6 rounded-full border-2 ${isDone ? 'bg-emerald-500 border-emerald-500' : 'border-stone-300 hover:border-emerald-400'} flex items-center justify-center flex-shrink-0 transition`}>
          <Check className={`w-3.5 h-3.5 ${isDone ? 'text-white' : 'text-transparent group-hover:text-stone-300'} transition`} />
        </button>
        <button onClick={onClick} className="flex-1 min-w-0 text-left">
          <div className={`text-sm flex items-center gap-2 flex-wrap ${isDone ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
            {task.scheduledTime && <span className="text-xs font-semibold text-orange-600 tabular-nums">{formatTimeShort(task.scheduledTime)}</span>}
            <span>{task.text}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${statusColors[task.status]}`}>{task.status}</span>
            {task.priority && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${task.priority === 'high' ? 'bg-rose-100 text-rose-700' : task.priority === 'medium' ? 'bg-amber-100 text-amber-700' : 'bg-stone-100 text-stone-500'}`}>{task.priority}</span>}
          </div>
        </button>
        <Edit2 className="w-3.5 h-3.5 text-stone-300 opacity-0 group-hover:opacity-100 transition" />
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
    done: projectTasks.filter((t) => t.status === 'done'),
  };
  const filterMap = {
    all: projectTasks,
    active: [...byStatus.today, ...byStatus.inbox, ...byStatus.later],
    inbox: byStatus.inbox,
    today: byStatus.today,
    later: byStatus.later,
    done: byStatus.done,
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

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-stone-500 hover:text-stone-700 flex items-center gap-1">
        <ChevronLeft className="w-4 h-4" /> Back to projects
      </button>

      {editing ? (
        <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4 space-y-2">
          <div className="flex gap-2">
            <input type="text" maxLength={2} value={editEmoji} onChange={(e) => setEditEmoji(e.target.value)} className="w-14 px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-center" />
            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="flex-1 px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm" />
          </div>
          <textarea placeholder="Description" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none" />
          <div className="flex gap-2 pt-2">
            <button onClick={saveProject} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Save</button>
            <button onClick={() => setEditing(false)} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
            <button onClick={deleteProject} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm"><Trash2 className="w-4 h-4" /></button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-4 group">
          <div className="flex items-start gap-3">
            <span className="text-3xl flex-shrink-0">{project.emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="text-xl font-semibold text-stone-800">{project.name}</div>
              {project.description && <div className="text-sm text-stone-500 mt-1">{project.description}</div>}
            </div>
            <button onClick={() => setEditing(true)} className="p-2 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-700 transition opacity-0 group-hover:opacity-100">
              <Edit2 className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 pt-3 border-t border-stone-100">
            <Stat label="Inbox" value={byStatus.inbox.length} color="text-stone-600" />
            <Stat label="Today" value={byStatus.today.length} color="text-orange-600" />
            <Stat label="Later" value={byStatus.later.length} color="text-stone-500" />
            <Stat label="Done" value={byStatus.done.length} color="text-emerald-600" />
          </div>
        </div>
      )}

      {showAddTask ? (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4">
          <input type="text" autoFocus placeholder="New task in this project" value={taskInput} onChange={(e) => setTaskInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTask()} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm" />
          <div className="flex gap-2 mt-3">
            <button onClick={handleAddTask} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Add</button>
            <button onClick={() => { setShowAddTask(false); setTaskInput(''); }} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowAddTask(true)} className="w-full bg-white border border-dashed border-stone-300 hover:border-orange-300 rounded-2xl p-3 text-sm text-stone-500 hover:text-orange-600 transition flex items-center justify-center gap-1.5">
          <Plus className="w-4 h-4" /> Add task to project
        </button>
      )}

      <div className="flex gap-1 bg-white rounded-xl border border-stone-200 p-1 overflow-x-auto">
        {[
          { id: 'active', label: 'Active' },
          { id: 'today', label: `Today (${byStatus.today.length})` },
          { id: 'inbox', label: `Inbox (${byStatus.inbox.length})` },
          { id: 'later', label: `Later (${byStatus.later.length})` },
          { id: 'done', label: `Done (${byStatus.done.length})` },
          { id: 'all', label: 'All' },
        ].map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${filter === f.id ? 'bg-orange-500 text-white' : 'text-stone-500 hover:bg-stone-100'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-6 text-center text-sm text-stone-500">
          No tasks here. {filter === 'done' ? "Get to it." : "Add one above."}
        </div>
      ) : (
        <div className="space-y-2">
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <Folder className="w-4 h-4" /> Projects
        </h2>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
            <Plus className="w-4 h-4" /> New project
          </button>
        )}
      </div>

      {showAdd && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-4 space-y-2">
          <div className="flex gap-2">
            <input type="text" maxLength={2} placeholder="📁" value={emoji} onChange={(e) => setEmoji(e.target.value)} className="w-14 px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-center" />
            <input type="text" autoFocus placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm" />
          </div>
          <textarea placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none" />
          <div className="flex gap-2">
            <button onClick={handleAdd} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Create</button>
            <button onClick={() => { setShowAdd(false); setName(''); setEmoji(''); setDescription(''); }} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
          </div>
        </div>
      )}

      {projects.length === 0 && !showAdd ? (
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <Folder className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-500 text-sm mt-2">No projects yet.</p>
          <p className="text-stone-400 text-xs mt-1">Group related tasks together. Track progress per project.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {projects.map((p) => {
            const projectTasks = tasks.filter((t) => t.projectId === p.id);
            const done = projectTasks.filter((t) => t.status === 'done').length;
            const total = projectTasks.length;
            const pct = total > 0 ? done / total : 0;
            return (
              <button key={p.id} onClick={() => setOpenProjectId(p.id)} className="w-full text-left bg-white hover:shadow-sm border border-stone-200 hover:border-stone-300 rounded-2xl p-4 transition group">
                <div className="flex items-center gap-3">
                  <span className="text-2xl flex-shrink-0">{p.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-stone-800 truncate">{p.name}</div>
                    {p.description && <div className="text-xs text-stone-500 mt-0.5 line-clamp-1">{p.description}</div>}
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 flex-shrink-0" />
                </div>
                {total > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-1.5">
                      <span>{done} of {total} done</span>
                      <span className="tabular-nums">{Math.round(pct * 100)}%</span>
                    </div>
                    <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all" style={{ width: `${pct * 100}%` }} />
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
