import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText, Plus, Search, X, Hash, ChevronLeft, Trash2, Edit2, Check, ListPlus, Paperclip, Image as ImageIcon,
} from 'lucide-react';
import { LABEL_STYLES, getLabelColor, cleanLabel } from '../lib/labels';

// Cap individual attachment size — base64 in localStorage adds ~33% overhead and
// the whole notes blob has to round-trip every save. 1MB per attachment is a
// reasonable ceiling for a single-machine app. We warn the user if they hit it.
const MAX_ATTACHMENT_BYTES = 1024 * 1024;

function NoteDetail({ note, allLabels, onBack, updateNote, onDelete, tasks, addTask, updateTask, deleteTask, setTab }) {
  // Default mode: 'read' if the note has any content, 'edit' if it's freshly created.
  const initialMode = (note.title || note.body || (note.labels && note.labels.length) || (note.attachments && note.attachments.length)) ? 'read' : 'edit';
  const [mode, setMode] = useState(initialMode);
  const [labelInput, setLabelInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [attachError, setAttachError] = useState(null);
  const fileInputRef = useRef(null);

  // Inline task-creation form state
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskDraft, setTaskDraft] = useState('');

  const noteLabels = note.labels || [];
  const attachments = note.attachments || [];
  const linkedTasks = tasks.filter((t) => t.noteId === note.id);

  const cleaned = cleanLabel(labelInput);
  const suggestions = labelInput
    ? allLabels.filter((l) => l.toLowerCase().includes(labelInput.toLowerCase()) && !noteLabels.includes(l)).slice(0, 8)
    : allLabels.filter((l) => !noteLabels.includes(l)).slice(0, 8);
  const canCreate = cleaned && !noteLabels.includes(cleaned) && !allLabels.find((l) => l === cleaned);

  // Functional updates — race-safe for incremental fields like labels/attachments.
  const addLabel = (raw) => {
    const clean = cleanLabel(raw);
    if (!clean) return;
    setLabelInput('');
    updateNote(note.id, (current) => {
      const existing = current.labels || [];
      if (existing.includes(clean)) return {};
      return { labels: [...existing, clean] };
    });
  };
  const removeLabel = (label) => {
    updateNote(note.id, (current) => ({
      labels: (current.labels || []).filter((l) => l !== label),
    }));
  };
  const handleLabelKey = (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      if (labelInput.trim()) { e.preventDefault(); addLabel(labelInput); }
    } else if (e.key === 'Backspace' && !labelInput && noteLabels.length > 0) {
      removeLabel(noteLabels[noteLabels.length - 1]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // === Attachments ===
  const ingestFile = (file) => {
    if (!file) return;
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setAttachError(`"${file.name}" is too big (${(file.size / 1024 / 1024).toFixed(1)} MB). Limit is 1 MB so the note can still save.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      updateNote(note.id, (current) => ({
        attachments: [...(current.attachments || []), {
          id: 'a-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name: file.name,
          type: file.type.startsWith('image/') ? 'image' : 'file',
          mime: file.type || 'application/octet-stream',
          size: file.size,
          dataUrl,
        }],
      }));
      setAttachError(null);
    };
    reader.onerror = () => setAttachError(`Failed to read "${file.name}"`);
    reader.readAsDataURL(file);
  };
  const removeAttachment = (id) => {
    updateNote(note.id, (current) => ({
      attachments: (current.attachments || []).filter((a) => a.id !== id),
    }));
  };

  // Paste handler — let user paste an image directly into the editor
  useEffect(() => {
    if (mode !== 'edit') return;
    const onPaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) ingestFile(file);
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, note.id]);

  // === Linked task creation ===
  // Open the inline prompt instead of immediately creating. Pre-fills with note title.
  const openTaskForm = () => {
    setTaskDraft(note.title?.trim() || '');
    setShowTaskForm(true);
  };
  const cancelTaskForm = () => {
    setShowTaskForm(false);
    setTaskDraft('');
  };
  const submitTaskForm = () => {
    const text = taskDraft.trim();
    if (!text) return;
    addTask(text, { status: 'today', noteId: note.id });
    setShowTaskForm(false);
    setTaskDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="font-display italic text-[13px] text-ink-500 hover:text-ink flex items-center gap-1">
          <ChevronLeft className="w-3.5 h-3.5" /> back to notes
        </button>
        <div className="flex items-center gap-2">
          {mode === 'read' ? (
            <button
              onClick={() => setMode('edit')}
              className="font-display italic text-[13px] text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
            >
              <Edit2 className="w-3 h-3" /> edit
            </button>
          ) : (
            <button
              onClick={() => setMode('read')}
              className="font-display italic text-[13px] text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
            >
              <Check className="w-3 h-3" /> done
            </button>
          )}
        </div>
      </div>

      {/* === READ MODE === */}
      {mode === 'read' && (
        <article className="space-y-5">
          <h1 className="font-display italic text-[36px] leading-tight text-ink">
            {note.title || <span className="text-ink-300">Untitled</span>}
          </h1>

          {noteLabels.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Hash className="w-3 h-3 text-ink-300 flex-shrink-0" />
              {noteLabels.map((l) => {
                const color = getLabelColor(l);
                return (
                  <span key={l} className={`text-[11px] px-2 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}>
                    #{l}
                  </span>
                );
              })}
            </div>
          )}

          {/* Body — rendered as plain text with paragraph breaks. Light styling, blog-post feel. */}
          {note.body ? (
            <div className="text-[16px] leading-[1.75] text-ink whitespace-pre-wrap font-body">
              {note.body}
            </div>
          ) : (
            <p className="text-[13px] text-ink-300 italic">— no body yet, hit edit to write —</p>
          )}

          {/* Image attachments rendered inline */}
          {attachments.filter((a) => a.type === 'image').length > 0 && (
            <div className="space-y-3">
              {attachments.filter((a) => a.type === 'image').map((a) => (
                <figure key={a.id}>
                  <img src={a.dataUrl} alt={a.name} className="max-w-full rounded-notebook border border-paper-400" />
                  <figcaption className="font-display italic text-[11px] text-ink-300 mt-1">{a.name}</figcaption>
                </figure>
              ))}
            </div>
          )}

          {/* File attachments as a download list */}
          {attachments.filter((a) => a.type === 'file').length > 0 && (
            <div className="space-y-1">
              <div className="eyebrow flex items-center gap-1.5">
                <Paperclip className="w-3 h-3" /> attachments
              </div>
              {attachments.filter((a) => a.type === 'file').map((a) => (
                <a
                  key={a.id}
                  href={a.dataUrl}
                  download={a.name}
                  className="flex items-center gap-2 py-1 text-[13px] text-ink hover:text-oxblood-500 transition"
                >
                  <Paperclip className="w-3 h-3" />
                  <span className="font-display italic">{a.name}</span>
                  <span className="font-mono text-[10px] text-ink-300 tabular-nums">{Math.ceil((a.size || 0) / 1024)} KB</span>
                </a>
              ))}
            </div>
          )}

          {/* Linked tasks */}
          {linkedTasks.length > 0 && (
            <div className="pt-4 border-t border-paper-300/60 space-y-2">
              <div className="eyebrow flex items-center gap-1.5">
                <ListPlus className="w-3 h-3" /> linked tasks
              </div>
              {linkedTasks.map((t) => (
                <div key={t.id} className="group flex items-center gap-2 py-1">
                  <button
                    onClick={() => updateTask(t.id, { status: t.status === 'done' ? 'today' : 'done', completedAt: t.status === 'done' ? null : Date.now() })}
                    className={`w-4 h-4 rounded-[2px] border flex items-center justify-center transition ${t.status === 'done' ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500 text-transparent hover:text-paper'}`}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </button>
                  <span className={`text-[14px] flex-1 ${t.status === 'done' ? 'text-ink-300 line-through' : 'text-ink'}`}>{t.text}</span>
                  <span className="font-mono text-[10px] text-ink-300">{t.status}</span>
                  <button
                    onClick={() => { if (confirm(`Delete task "${t.text}"?`)) deleteTask(t.id); }}
                    title="Delete task"
                    className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {showTaskForm && (
            <TaskDraftForm
              value={taskDraft}
              onChange={setTaskDraft}
              onSubmit={submitTaskForm}
              onCancel={cancelTaskForm}
            />
          )}

          <div className="pt-4 border-t border-paper-300/60 flex items-center justify-between">
            <span className="font-display italic text-[11px] text-ink-300">saved · {new Date(note.updatedAt).toLocaleString()}</span>
            <div className="flex items-center gap-3">
              {!showTaskForm && (
                <button
                  onClick={openTaskForm}
                  className="font-display italic text-[12px] text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1"
                >
                  <ListPlus className="w-3 h-3" /> make this a task
                </button>
              )}
              <button onClick={onDelete} className="font-display italic text-[12px] text-ink-300 hover:text-oxblood-500 flex items-center gap-1">
                <Trash2 className="w-3 h-3" /> delete
              </button>
            </div>
          </div>
        </article>
      )}

      {/* === EDIT MODE === */}
      {mode === 'edit' && (
        <div>
          <input
            type="text" value={note.title}
            onChange={(e) => updateNote(note.id, { title: e.target.value })}
            placeholder="Untitled"
            className="w-full px-0 pt-2 pb-1 text-[28px] font-display italic bg-transparent outline-none text-ink placeholder:text-ink-300"
            autoFocus={!note.title}
          />

          {/* Labels editor */}
          <div className="pt-1 pb-3 relative border-b border-paper-300/60">
            <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
              <Hash className="w-3 h-3 text-ink-300 flex-shrink-0" />
              {noteLabels.map((l) => {
                const color = getLabelColor(l);
                return (
                  <span key={l} className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}>
                    #{l}
                    <button onClick={() => removeLabel(l)} className="opacity-60 hover:opacity-100"><X className="w-2.5 h-2.5" /></button>
                  </span>
                );
              })}
              <input
                type="text" value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                onKeyDown={handleLabelKey}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder={noteLabels.length === 0 ? 'add labels…' : 'add…'}
                className="flex-1 min-w-[100px] bg-transparent outline-none text-ink placeholder:text-ink-300 text-[11px] italic py-1"
              />
            </div>
            {showSuggestions && (suggestions.length > 0 || canCreate) && (
              <div className="absolute top-full left-0 right-0 mt-1 pn-card p-2 z-10 max-h-56 overflow-y-auto">
                {suggestions.length > 0 && (
                  <>
                    <div className="eyebrow mb-1">
                      {labelInput ? 'matching' : 'existing labels'}
                    </div>
                    <div className="flex flex-wrap gap-1 px-1">
                      {suggestions.map((l) => {
                        const color = getLabelColor(l);
                        return (
                          <button
                            key={l}
                            onMouseDown={(e) => { e.preventDefault(); addLabel(l); }}
                            className={`text-[11px] px-2 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}
                          >
                            #{l}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {canCreate && (
                  <button
                    onMouseDown={(e) => { e.preventDefault(); addLabel(labelInput); }}
                    className="mt-2 w-full text-left px-2 py-1 text-[12px] text-oxblood-500 hover:bg-oxblood-50 rounded font-display italic"
                  >
                    + create <span className="font-medium">#{cleaned}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <textarea
            value={note.body}
            onChange={(e) => updateNote(note.id, { body: e.target.value })}
            placeholder="Start typing… (you can also paste images directly)"
            rows={14}
            className="w-full mt-4 px-0 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic resize-none leading-relaxed font-body text-[15px]"
          />

          {/* Attachment action row */}
          <div className="flex items-center gap-3 mt-2 pt-2 border-t border-paper-300/60">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="font-display italic text-[12px] text-ink-500 hover:text-oxblood-500 flex items-center gap-1"
            >
              <Paperclip className="w-3 h-3" /> attach file or image
            </button>
            {!showTaskForm && (
              <button
                onClick={openTaskForm}
                className="font-display italic text-[12px] text-ink-500 hover:text-oxblood-500 flex items-center gap-1"
              >
                <ListPlus className="w-3 h-3" /> make a task from this
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                Array.from(e.target.files || []).forEach(ingestFile);
                e.target.value = '';
              }}
            />
          </div>

          {showTaskForm && (
            <TaskDraftForm
              value={taskDraft}
              onChange={setTaskDraft}
              onSubmit={submitTaskForm}
              onCancel={cancelTaskForm}
            />
          )}

          {attachError && (
            <div className="mt-2 text-[11px] italic text-oxblood-500">{attachError}</div>
          )}

          {/* Attachments preview in edit mode (compact thumbnails) */}
          {attachments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {attachments.map((a) => (
                <div key={a.id} className="group relative">
                  {a.type === 'image' ? (
                    <img src={a.dataUrl} alt={a.name} className="w-20 h-20 object-cover rounded-notebook border border-paper-400" />
                  ) : (
                    <div className="w-20 h-20 rounded-notebook border border-paper-400 flex flex-col items-center justify-center text-center px-1 bg-paper-100/40">
                      <Paperclip className="w-4 h-4 text-ink-500" />
                      <span className="font-display italic text-[10px] text-ink-500 truncate mt-1 w-full">{a.name}</span>
                    </div>
                  )}
                  <button
                    onClick={() => removeAttachment(a.id)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-oxblood-500 text-paper opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
                    title="Remove attachment"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Linked tasks list also shown in edit mode for visibility */}
          {linkedTasks.length > 0 && (
            <div className="mt-5 pt-3 border-t border-paper-300/60 space-y-1">
              <div className="eyebrow flex items-center gap-1.5 mb-1">
                <ListPlus className="w-3 h-3" /> linked tasks <span className="text-ink-300">({linkedTasks.length})</span>
              </div>
              {linkedTasks.map((t) => (
                <div key={t.id} className="group flex items-center gap-2 py-0.5">
                  <button
                    onClick={() => updateTask(t.id, { status: t.status === 'done' ? 'today' : 'done', completedAt: t.status === 'done' ? null : Date.now() })}
                    className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center transition ${t.status === 'done' ? 'bg-oxblood-500 border-oxblood-500 text-paper' : 'border-ink-500 hover:border-oxblood-500 text-transparent hover:text-paper'}`}
                  >
                    <Check className="w-2 h-2" />
                  </button>
                  <span className={`text-[13px] flex-1 ${t.status === 'done' ? 'text-ink-300 line-through' : 'text-ink'}`}>{t.text}</span>
                  <span className="font-mono text-[10px] text-ink-300">{t.status}</span>
                  <button
                    onClick={() => { if (confirm(`Delete task "${t.text}"?`)) deleteTask(t.id); }}
                    title="Delete task"
                    className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-paper-300/60 pt-3 mt-4 flex items-center justify-between">
            <span className="font-display italic text-[11px] text-ink-300">saved · {new Date(note.updatedAt).toLocaleString()}</span>
            <button onClick={onDelete} className="font-display italic text-[12px] text-ink-300 hover:text-oxblood-500 flex items-center gap-1 transition">
              <Trash2 className="w-3 h-3" /> delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Inline form for making a task from a note. Pre-filled with note title; user
// can edit before submitting. Enter = save, Esc = cancel.
function TaskDraftForm({ value, onChange, onSubmit, onCancel }) {
  return (
    <div className="pn-card p-3 mt-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
      <label className="eyebrow flex items-center gap-1 mb-1.5">
        <ListPlus className="w-3 h-3" /> Make a task from this note
      </label>
      <div className="flex gap-2">
        <input
          type="text" autoFocus value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmit();
            if (e.key === 'Escape') onCancel();
          }}
          placeholder="Task name (edit as needed)"
          className="flex-1 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[14px]"
        />
        <button
          onClick={onSubmit}
          disabled={!value.trim()}
          className="px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[13px]"
        >
          Add task
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">
          Cancel
        </button>
      </div>
      <div className="text-[10px] text-ink-300 italic mt-1.5">
        Task lands in Today, stays linked to this note.
      </div>
    </div>
  );
}

export default function NotesView({ notes, addNote, updateNote, deleteNote, tasks, addTask, updateTask, deleteTask, setTab, openNoteId, setOpenNoteId }) {
  // Use lifted state (from App) when provided so other tabs can open a specific note.
  // Fallback to local state if parent didn't lift (defensive).
  const [localOpenId, setLocalOpenId] = useState(null);
  const openId = openNoteId !== undefined ? openNoteId : localOpenId;
  const setOpenId = setOpenNoteId !== undefined ? setOpenNoteId : setLocalOpenId;
  const [search, setSearch] = useState('');
  const [activeLabels, setActiveLabels] = useState([]);

  const labelCounts = useMemo(() => {
    const m = new Map();
    notes.forEach((n) => (n.labels || []).forEach((l) => m.set(l, (m.get(l) || 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [notes]);

  const allLabels = useMemo(() => labelCounts.map(([l]) => l), [labelCounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (activeLabels.length > 0) {
        const noteLabels = n.labels || [];
        if (!activeLabels.every((l) => noteLabels.includes(l))) return false;
      }
      if (q) {
        const inTitle = (n.title || '').toLowerCase().includes(q);
        const inBody = (n.body || '').toLowerCase().includes(q);
        const inLabels = (n.labels || []).some((l) => l.toLowerCase().includes(q));
        if (!inTitle && !inBody && !inLabels) return false;
      }
      return true;
    });
  }, [notes, search, activeLabels]);

  const toggleLabelFilter = (label) => {
    setActiveLabels((prev) => prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]);
  };

  const openNote = openId ? notes.find((n) => n.id === openId) : null;

  if (openNote) {
    return (
      <NoteDetail
        note={openNote}
        allLabels={allLabels}
        onBack={() => setOpenId(null)}
        updateNote={updateNote}
        onDelete={() => { if (confirm('Delete this note?')) { deleteNote(openNote.id); setOpenId(null); } }}
        tasks={tasks}
        addTask={addTask}
        updateTask={updateTask}
        deleteTask={deleteTask}
        setTab={setTab}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <FileText className="w-5 h-5 text-oxblood-500" /> Notes
        </h1>
        <button onClick={() => { const id = addNote(); setOpenId(id); }} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" /> New note
        </button>
      </div>

      {notes.length > 0 && (
        <div className="relative">
          <Search className="absolute left-1 top-2.5 w-3.5 h-3.5 text-ink-300" />
          <input
            type="text" placeholder="search title, body, or labels…"
            value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-7 pb-2 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic text-[14px]"
            style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-1 top-2.5 text-ink-300 hover:text-ink"><X className="w-3 h-3" /></button>}
        </div>
      )}

      {labelCounts.length > 0 && (
        <div>
          <div className="eyebrow flex items-center gap-2 mb-2">
            <Hash className="w-3 h-3" /> filter by label
            {activeLabels.length > 0 && (
              <button onClick={() => setActiveLabels([])} className="ml-auto text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600 not-italic">
                clear ({activeLabels.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {labelCounts.map(([label, count]) => {
              const color = getLabelColor(label);
              const isActive = activeLabels.includes(label);
              return (
                <button
                  key={label}
                  onClick={() => toggleLabelFilter(label)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-display italic transition ${isActive ? LABEL_STYLES[color].active : LABEL_STYLES[color].chip}`}
                >
                  #{label} <span className="opacity-60 ml-0.5">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="pn-card px-6 py-8 text-center">
          <FileText className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[15px] text-ink mt-2">No notes yet.</p>
          <p className="text-[12px] text-ink-300 mt-1 italic">Tag with labels like #ideas, #work, #personal.</p>
        </div>
      ) : (
        <div>
          {filtered.map((n) => {
            const attachmentCount = (n.attachments || []).length;
            const linkedTaskCount = tasks.filter((t) => t.noteId === n.id).length;
            return (
              <button key={n.id} onClick={() => setOpenId(n.id)} className="w-full text-left py-3 border-b border-paper-300/60 group transition">
                <div className="font-display italic text-[18px] text-ink truncate">
                  {n.title || <span className="text-ink-300">Untitled</span>}
                </div>
                {n.body && <div className="text-[13px] text-ink-500 mt-1 line-clamp-2 font-body">{n.body}</div>}
                {(n.labels || []).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {n.labels.map((l) => {
                      const color = getLabelColor(l);
                      return (
                        <span key={l} className={`text-[10px] px-1.5 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}>
                          #{l}
                        </span>
                      );
                    })}
                  </div>
                )}
                <div className="font-mono text-[10px] text-ink-300 mt-2 tabular-nums flex items-center gap-3">
                  <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                  {attachmentCount > 0 && (
                    <span className="flex items-center gap-1"><Paperclip className="w-2.5 h-2.5" /> {attachmentCount}</span>
                  )}
                  {linkedTaskCount > 0 && (
                    <span className="flex items-center gap-1"><ListPlus className="w-2.5 h-2.5" /> {linkedTaskCount}</span>
                  )}
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (search || activeLabels.length > 0) && (
            <div className="text-center text-[13px] text-ink-300 italic py-6">
              No notes match
              {search && <> "{search}"</>}
              {search && activeLabels.length > 0 && ' and'}
              {activeLabels.length > 0 && <> {activeLabels.map((l) => '#' + l).join(', ')}</>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
