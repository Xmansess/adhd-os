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
      <button onClick={onBack} className="font-display italic text-[13px] text-ink-500 hover:text-ink flex items-center gap-1">
        <ChevronLeft className="w-3.5 h-3.5" /> back to notes
      </button>
      <div>
        <input
          type="text" value={note.title}
          onChange={(e) => updateNote(note.id, { title: e.target.value })}
          placeholder="Untitled"
          className="w-full px-0 pt-2 pb-1 text-[28px] font-display italic bg-transparent outline-none text-ink placeholder:text-ink-300"
          autoFocus={!note.title}
        />

        {/* Labels */}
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
          placeholder="Start typing…"
          rows={18}
          className="w-full mt-4 px-0 bg-transparent outline-none text-ink placeholder:text-ink-300 placeholder:italic resize-none leading-relaxed font-body text-[15px]"
        />
        <div className="border-t border-paper-300/60 pt-3 flex items-center justify-between">
          <span className="font-display italic text-[11px] text-ink-300">saved · {new Date(note.updatedAt).toLocaleString()}</span>
          <button onClick={onDelete} className="font-display italic text-[12px] text-ink-300 hover:text-oxblood-500 flex items-center gap-1 transition">
            <Trash2 className="w-3 h-3" /> delete
          </button>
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
          {filtered.map((n) => (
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
              <div className="font-mono text-[10px] text-ink-300 mt-2 tabular-nums">{new Date(n.updatedAt).toLocaleDateString()}</div>
            </button>
          ))}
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
