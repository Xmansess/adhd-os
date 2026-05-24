import { useMemo, useState } from 'react';
import { FileText, Plus, Search, X, Hash, ChevronLeft, Trash2 } from 'lucide-react';
import { LABEL_STYLES, getLabelColor, cleanLabel } from '../lib/labels';

function NoteDetail({ note, allLabels, onBack, updateNote, onDelete }) {
  const [labelInput, setLabelInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const noteLabels = note.labels || [];
  const cleaned = cleanLabel(labelInput);
  const suggestions = labelInput
    ? allLabels.filter((l) => l.toLowerCase().includes(labelInput.toLowerCase()) && !noteLabels.includes(l)).slice(0, 8)
    : allLabels.filter((l) => !noteLabels.includes(l)).slice(0, 8);

  const canCreate = cleaned && !noteLabels.includes(cleaned) && !allLabels.find((l) => l === cleaned);

  const addLabel = (raw) => {
    const clean = cleanLabel(raw);
    if (!clean) return;
    if (noteLabels.includes(clean)) { setLabelInput(''); return; }
    updateNote(note.id, { labels: [...noteLabels, clean] });
    setLabelInput('');
  };

  const removeLabel = (label) => {
    updateNote(note.id, { labels: noteLabels.filter((l) => l !== label) });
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

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-stone-500 hover:text-stone-700 flex items-center gap-1">
        <ChevronLeft className="w-4 h-4" /> Back to notes
      </button>
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm">
        <input
          type="text"
          value={note.title}
          onChange={(e) => updateNote(note.id, { title: e.target.value })}
          placeholder="Untitled"
          className="w-full px-5 pt-5 pb-2 text-xl font-semibold bg-transparent outline-none text-stone-800 placeholder:text-stone-300"
          autoFocus={!note.title}
        />
        <div className="px-5 pb-2 relative">
          <div className="flex flex-wrap items-center gap-1.5 min-h-[28px]">
            <Hash className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
            {noteLabels.map((l) => {
              const color = getLabelColor(l);
              return (
                <span key={l} className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${LABEL_STYLES[color].chip}`}>
                  #{l}
                  <button onClick={() => removeLabel(l)} className="opacity-60 hover:opacity-100"><X className="w-3 h-3" /></button>
                </span>
              );
            })}
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={handleLabelKey}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder={noteLabels.length === 0 ? 'Add labels (e.g. ideas, work)…' : 'Add…'}
              className="flex-1 min-w-[100px] bg-transparent outline-none text-stone-700 placeholder:text-stone-400 text-xs py-1"
            />
          </div>
          {showSuggestions && (suggestions.length > 0 || canCreate) && (
            <div className="absolute top-full left-5 right-5 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg p-2 z-10 max-h-56 overflow-y-auto">
              {suggestions.length > 0 && (
                <>
                  <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold px-2 py-1">
                    {labelInput ? 'Matching labels' : 'Existing labels'}
                  </div>
                  <div className="flex flex-wrap gap-1 px-1">
                    {suggestions.map((l) => {
                      const color = getLabelColor(l);
                      return (
                        <button
                          key={l}
                          onMouseDown={(e) => { e.preventDefault(); addLabel(l); }}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${LABEL_STYLES[color].chip}`}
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
                  className="mt-1 w-full text-left px-2 py-1.5 text-xs text-orange-600 hover:bg-orange-50 rounded transition"
                >
                  + Create <span className="font-semibold">#{cleaned}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <textarea
          value={note.body}
          onChange={(e) => updateNote(note.id, { body: e.target.value })}
          placeholder="Start typing…"
          rows={14}
          className="w-full px-5 pb-5 bg-transparent outline-none text-stone-700 placeholder:text-stone-300 resize-none leading-relaxed"
        />
        <div className="border-t border-stone-100 px-5 py-3 flex items-center justify-between">
          <span className="text-xs text-stone-400">Saved · {new Date(note.updatedAt).toLocaleString()}</span>
          <button onClick={onDelete} className="text-xs text-stone-400 hover:text-rose-600 flex items-center gap-1 transition"><Trash2 className="w-3 h-3" /> Delete</button>
        </div>
      </div>
    </div>
  );
}

export default function NotesView({ notes, addNote, updateNote, deleteNote }) {
  const [openId, setOpenId] = useState(null);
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
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <FileText className="w-4 h-4" /> Notes
        </h2>
        <button onClick={() => { const id = addNote(); setOpenId(id); }} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
          <Plus className="w-4 h-4" /> New note
        </button>
      </div>

      {notes.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 px-4 py-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-stone-400" />
          <input type="text" placeholder="Search title, body, or labels…" value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent outline-none text-stone-800 placeholder:text-stone-400 text-sm" />
          {search && <button onClick={() => setSearch('')} className="text-stone-400 hover:text-stone-700"><X className="w-3.5 h-3.5" /></button>}
        </div>
      )}

      {labelCounts.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Hash className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Filter by label</span>
            {activeLabels.length > 0 && (
              <button onClick={() => setActiveLabels([])} className="text-xs text-orange-600 hover:text-orange-700 ml-auto">
                Clear ({activeLabels.length})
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
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${isActive ? LABEL_STYLES[color].active : LABEL_STYLES[color].chip}`}
                >
                  #{label} <span className="opacity-60 ml-0.5">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-8 text-center">
          <FileText className="w-6 h-6 text-stone-300 mx-auto" />
          <p className="text-stone-500 text-sm mt-2">No notes yet.</p>
          <p className="text-stone-400 text-xs mt-1">Tag with labels like #ideas, #work, #personal.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <button key={n.id} onClick={() => setOpenId(n.id)} className="w-full text-left bg-white rounded-2xl border border-stone-200 p-4 hover:border-stone-300 hover:shadow-sm transition group">
              <div className="font-medium text-stone-800 truncate">{n.title || <span className="text-stone-400">Untitled</span>}</div>
              {n.body && <div className="text-sm text-stone-500 mt-1 line-clamp-2">{n.body}</div>}
              {(n.labels || []).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {n.labels.map((l) => {
                    const color = getLabelColor(l);
                    return (
                      <span key={l} className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${LABEL_STYLES[color].chip}`}>
                        #{l}
                      </span>
                    );
                  })}
                </div>
              )}
              <div className="text-xs text-stone-400 mt-2">{new Date(n.updatedAt).toLocaleDateString()}</div>
            </button>
          ))}
          {filtered.length === 0 && (search || activeLabels.length > 0) && (
            <div className="text-center text-stone-400 text-sm py-6">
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
