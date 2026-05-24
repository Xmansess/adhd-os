import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Plus, Trash2, Check, Edit2, ChevronRight, Target, Hash, X,
  Paperclip, GripVertical,
} from 'lucide-react';
import LabelChipsInput from '../components/LabelChipsInput';
import { LABEL_STYLES, getLabelColor } from '../lib/labels';
import { ingestAttachment, purgeAttachment, getAttachmentUrl, formatBytes } from '../lib/attachments';

// Shows an image attachment that lives on disk. Resolves the object URL lazily
// and revokes it on unmount so we don't leak handles when scrolling a long list.
function DiskImage({ attachment, entityKey, entityId, className, alt }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let cancelled = false;
    let urlToRevoke = null;
    getAttachmentUrl(attachment, { entityKey, entityId }).then((url) => {
      if (cancelled) {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      if (url && url.startsWith('blob:')) urlToRevoke = url;
      setSrc(url);
    });
    return () => {
      cancelled = true;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [attachment, entityKey, entityId]);
  if (!src) {
    return <div className={className} style={{ background: 'rgba(0,0,0,.04)' }} />;
  }
  return <img src={src} alt={alt || attachment.name} className={className} />;
}

// Download link for a disk-stored file. Fetches the blob on click and triggers
// the browser's "Save As…" without keeping the URL alive.
function DiskFileLink({ attachment, entityKey, entityId, className, children }) {
  const download = async (e) => {
    e.preventDefault();
    const url = await getAttachmentUrl(attachment, { entityKey, entityId });
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 5_000);
  };
  return (
    <a href="#" onClick={download} className={className} download={attachment.name}>
      {children}
    </a>
  );
}

// Renders one attachment in either "thumbnail" (edit/preview) or "row" (read) mode.
function AttachmentTile({ attachment, entityKey, entityId, onRemove, mode = 'preview' }) {
  const isImage = attachment.type === 'image';
  const isDisk = attachment.kind === 'disk';
  const inlineSrc = attachment.dataUrl;

  if (mode === 'preview') {
    return (
      <div className="group relative">
        {isImage ? (
          isDisk ? (
            <DiskImage attachment={attachment} entityKey={entityKey} entityId={entityId}
              className="w-20 h-20 object-cover rounded-notebook border border-paper-400" />
          ) : (
            <img src={inlineSrc} alt={attachment.name} className="w-20 h-20 object-cover rounded-notebook border border-paper-400" />
          )
        ) : (
          <div className="w-20 h-20 rounded-notebook border border-paper-400 flex flex-col items-center justify-center text-center px-1 bg-paper-100/40">
            <Paperclip className="w-4 h-4 text-ink-500" />
            <span className="font-display italic text-[10px] text-ink-500 truncate mt-1 w-full">{attachment.name}</span>
          </div>
        )}
        {onRemove && (
          <button onClick={onRemove}
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-oxblood-500 text-paper opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
            title="Remove attachment"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  // Read mode — full-size image or download row
  if (isImage) {
    return isDisk ? (
      <figure>
        <DiskImage attachment={attachment} entityKey={entityKey} entityId={entityId}
          className="max-w-full rounded-notebook border border-paper-400" />
        <figcaption className="font-display italic text-[11px] text-ink-300 mt-1">{attachment.name}</figcaption>
      </figure>
    ) : (
      <figure>
        <img src={inlineSrc} alt={attachment.name} className="max-w-full rounded-notebook border border-paper-400" />
        <figcaption className="font-display italic text-[11px] text-ink-300 mt-1">{attachment.name}</figcaption>
      </figure>
    );
  }
  const linkClass = "flex items-center gap-2 py-1 text-[13px] text-ink hover:text-oxblood-500 transition";
  if (isDisk) {
    return (
      <DiskFileLink attachment={attachment} entityKey={entityKey} entityId={entityId} className={linkClass}>
        <Paperclip className="w-3 h-3" />
        <span className="font-display italic">{attachment.name}</span>
        <span className="font-mono text-[10px] text-ink-300 tabular-nums">{formatBytes(attachment.size)}</span>
        <span className="font-mono text-[9px] text-ink-300 italic">on disk</span>
      </DiskFileLink>
    );
  }
  return (
    <a href={inlineSrc} download={attachment.name} className={linkClass}>
      <Paperclip className="w-3 h-3" />
      <span className="font-display italic">{attachment.name}</span>
      <span className="font-mono text-[10px] text-ink-300 tabular-nums">{formatBytes(attachment.size)}</span>
    </a>
  );
}

// Generate a stable id up-front for the draft book so attachments can go to
// disk before save. If the user cancels we clean those files up.
function genDraftBookId() {
  return 'b-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Editor used by both "add a book" and inline-edit of an existing book.
// New books pre-generate `book.id` so disk attachments have a real destination
// the moment the user drops a file. Cancel/delete purges orphan disk files.
function BookEditor({ book, isNew, allLabels, onSave, onCancel, onDelete, onAttachmentsChange }) {
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author || '');
  const [totalPages, setTotalPages] = useState(book.totalPages ? String(book.totalPages) : '');
  const [currentPage, setCurrentPage] = useState(book.currentPage ? String(book.currentPage) : '0');
  const [dailyGoalPages, setDailyGoalPages] = useState(String(book.dailyGoalPages || 10));
  const [why, setWhy] = useState(book.why || '');
  // Labels are tracked locally and committed on Save (book is a new draft when editing
  // an unsaved one; if it's an existing book the parent's `onSave` patches them).
  const [labels, setLabels] = useState(book.labels || []);
  const [attachments, setAttachments] = useState(book.attachments || []);
  const [attachError, setAttachError] = useState(null);
  const fileRef = useRef(null);

  // For existing books we want attachment changes to persist instantly so a
  // half-uploaded PDF survives an accidental Cancel. For new books we wait
  // until Save and purge disk files on Cancel.
  const isExisting = !!book.id && !isNew;
  const entityId = book.id; // always set (existing or pre-generated draft)

  const inlineTotal = attachments.reduce((s, a) => s + (a.kind !== 'disk' ? (a.size || 0) : 0), 0);

  const handleFile = async (file) => {
    if (!file) return;
    const res = await ingestAttachment(file, {
      entityKey: 'books',
      entityId,
      existingTotal: inlineTotal,
    });
    if (!res.ok) { setAttachError(res.error); return; }
    setAttachError(null);
    const next = [...attachments, res.attachment];
    setAttachments(next);
    if (isExisting && onAttachmentsChange) onAttachmentsChange(next);
  };

  const removeAttachment = async (att) => {
    await purgeAttachment(att, { entityKey: 'books', entityId });
    const next = attachments.filter((a) => a.id !== att.id);
    setAttachments(next);
    if (isExisting && onAttachmentsChange) onAttachmentsChange(next);
  };

  const save = () => {
    if (!title.trim()) return;
    onSave({
      id: book.id,
      title: title.trim(),
      author: author.trim(),
      totalPages: parseInt(totalPages, 10) || null,
      currentPage: parseInt(currentPage, 10) || 0,
      dailyGoalPages: Math.max(1, parseInt(dailyGoalPages, 10) || 10),
      why: why.trim(),
      labels,
      attachments,
    });
  };

  // Cancel on a new book — purge any disk files the user uploaded so we don't
  // leak orphaned files in the folder.
  const cancel = async () => {
    if (isNew) {
      for (const a of attachments) {
        if (a.kind === 'disk') {
          await purgeAttachment(a, { entityKey: 'books', entityId }).catch(() => {});
        }
      }
    }
    onCancel();
  };

  return (
    <div className="pn-card p-4 space-y-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
      <input
        type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title"
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[18px]"
      />
      <input
        type="text" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (optional)"
        className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm"
      />
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="eyebrow block mb-1">Total pages</label>
          <input type="number" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} placeholder="—" className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-sm tabular-nums" />
        </div>
        <div className="flex-1">
          <label className="eyebrow block mb-1">On page</label>
          <input type="number" value={currentPage} onChange={(e) => setCurrentPage(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-sm tabular-nums" />
        </div>
        <div className="flex-1">
          <label className="eyebrow block mb-1">Per day</label>
          <input type="number" value={dailyGoalPages} onChange={(e) => setDailyGoalPages(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none font-mono text-sm tabular-nums" />
        </div>
      </div>
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Hash className="w-3 h-3" /> Categories
        </label>
        <LabelChipsInput
          labels={labels}
          allLabels={allLabels}
          onAdd={(l) => setLabels((prev) => (prev.includes(l) ? prev : [...prev, l]))}
          onRemove={(l) => setLabels((prev) => prev.filter((x) => x !== l))}
          placeholder="add categories (e.g. fiction, business, philosophy)…"
        />
      </div>
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1">
          <Target className="w-3 h-3" /> Why I'm reading this
        </label>
        <textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} placeholder="What you'll get from finishing it." className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm font-body italic resize-none" />
      </div>

      {/* Attachments */}
      <div>
        <label className="eyebrow flex items-center gap-1 mb-1.5">
          <Paperclip className="w-3 h-3" /> Attached files
        </label>
        <div className="flex flex-wrap gap-2 items-center">
          {attachments.map((a) => (
            <AttachmentTile
              key={a.id}
              attachment={a}
              entityKey="books"
              entityId={entityId}
              onRemove={() => removeAttachment(a)}
              mode="preview"
            />
          ))}
          <button
            onClick={() => fileRef.current?.click()}
            className="w-20 h-20 rounded-notebook border border-dashed border-paper-400 text-ink-300 hover:text-oxblood-500 hover:border-oxblood-300 flex flex-col items-center justify-center transition"
            title="Add a PDF, image, or note"
          >
            <Plus className="w-4 h-4" />
            <span className="font-display italic text-[10px] mt-0.5">attach</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              Array.from(e.target.files || []).forEach(handleFile);
              e.target.value = '';
            }}
          />
        </div>
        {attachError && (
          <div className="mt-2 text-[11px] italic text-oxblood-500">{attachError}</div>
        )}
        <div className="mt-2 text-[10px] italic text-ink-300">
          Connect a folder in Settings to attach books and PDFs of any size.
          Without a folder, files are stored inline (1 MB cap per file).
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
        <button onClick={cancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
        )}
      </div>
    </div>
  );
}

// Tiny inline chip cluster — renders a book's labels under its title.
function LabelChipsRow({ labels = [] }) {
  if (labels.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {labels.map((l) => {
        const color = getLabelColor(l);
        return (
          <span key={l} className={`text-[10px] px-1.5 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}>
            #{l}
          </span>
        );
      })}
    </div>
  );
}

// Small badge near a book card showing how many files are attached.
function AttachmentCountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-300 tabular-nums">
      <Paperclip className="w-2.5 h-2.5" /> {count}
    </span>
  );
}

export default function BooksView({ books, addBook, updateBook, deleteBook, startReading, finishBook, returnToBacklog, setBookStatus }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [activeLabels, setActiveLabels] = useState([]); // AND-filter
  // Drag state — which book is being dragged, and which section we'd drop into.
  const [dragBookId, setDragBookId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  // Aggregate all labels used across the bookshelf for suggestions + filter row.
  const labelCounts = useMemo(() => {
    const m = new Map();
    books.forEach((b) => (b.labels || []).forEach((l) => m.set(l, (m.get(l) || 0) + 1)));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [books]);
  const allLabels = labelCounts.map(([l]) => l);

  // Apply the active-label AND-filter to each section.
  const matchesFilter = (b) => {
    if (activeLabels.length === 0) return true;
    const bookLabels = b.labels || [];
    return activeLabels.every((l) => bookLabels.includes(l));
  };

  const toggleLabelFilter = (label) => {
    setActiveLabels((prev) => prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]);
  };

  const reading = books.filter((b) => b.status === 'reading' && matchesFilter(b));
  const backlog = books.filter((b) => b.status === 'backlog' && matchesFilter(b));
  const finished = books.filter((b) => b.status === 'done' && matchesFilter(b));

  // Total counts (unfiltered) for the heading
  const totalReading = books.filter((b) => b.status === 'reading').length;
  const totalBacklog = books.filter((b) => b.status === 'backlog').length;
  const totalFinished = books.filter((b) => b.status === 'done').length;

  // --- DnD handlers shared by every section -----------------------------
  const onDragStart = (book) => (e) => {
    setDragBookId(book.id);
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `book:${book.id}`);
    } catch {}
  };
  const onDragEnd = () => {
    setDragBookId(null);
    setDragOverStatus(null);
  };
  const onSectionDragOver = (status) => (e) => {
    if (!dragBookId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) setDragOverStatus(status);
  };
  const onSectionDrop = (status) => (e) => {
    e.preventDefault();
    const id = dragBookId;
    setDragBookId(null);
    setDragOverStatus(null);
    if (!id) return;
    const book = books.find((b) => b.id === id);
    if (!book || book.status === status) return;
    if (setBookStatus) setBookStatus(id, status);
    else if (status === 'reading') startReading(id);
    else if (status === 'done') finishBook(id);
    else if (status === 'backlog') returnToBacklog(id);
  };

  const isDragging = !!dragBookId;
  const sectionStyle = (status) => ({
    transition: 'background-color 120ms ease, outline-color 120ms ease',
    outline: isDragging
      ? (dragOverStatus === status
          ? '1.5px dashed var(--pn-accent)'
          : '1px dashed var(--pn-hairline)')
      : 'none',
    outlineOffset: '6px',
    background: dragOverStatus === status ? 'rgba(124, 45, 18, 0.04)' : 'transparent',
    borderRadius: '4px',
    padding: isDragging ? '8px' : '0',
    margin: isDragging ? '-8px' : '0',
  });

  return (
    <div className="space-y-10">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-oxblood-500" /> The bookshelf
        </h1>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add a book
          </button>
        )}
      </div>

      {showAdd && (
        <BookEditor
          book={{ id: genDraftBookId(), title: '', author: '', totalPages: null, currentPage: 0, dailyGoalPages: 10, why: '', labels: [], attachments: [] }}
          isNew
          allLabels={allLabels}
          onSave={(patch) => { addBook(patch); setShowAdd(false); }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {/* Filter by category */}
      {labelCounts.length > 0 && (
        <div>
          <div className="eyebrow flex items-center gap-2 mb-2">
            <Hash className="w-3 h-3" /> filter by category
            {activeLabels.length > 0 && (
              <button onClick={() => setActiveLabels([])} className="ml-auto text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600 not-italic flex items-center gap-1">
                <X className="w-3 h-3" /> clear ({activeLabels.length})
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

      {isDragging && (
        <div className="text-[12px] italic text-oxblood-500 -mb-4">
          drop on a section heading to move
        </div>
      )}

      {/* Reading now */}
      <section
        onDragOver={onSectionDragOver('reading')}
        onDrop={onSectionDrop('reading')}
        style={sectionStyle('reading')}
      >
        <h2 className="font-display italic text-[20px] text-ink mb-3">
          Currently reading <span className="text-ink-300">({reading.length}{activeLabels.length > 0 ? ` of ${totalReading}` : ''})</span>
        </h2>
        {reading.length === 0 ? (
          <div className="pn-card px-6 py-6 text-center">
            <p className="font-body italic text-[14px] text-ink-500">
              {activeLabels.length > 0
                ? 'No reading books match the filter.'
                : (isDragging ? '↓ drop here to start reading' : 'No book in progress.')}
            </p>
            <p className="text-[12px] text-ink-300 mt-1 italic">
              {activeLabels.length > 0 ? 'Clear the filter or pick a different category.' : 'Move one from your backlog and Today will start nudging you.'}
            </p>
          </div>
        ) : (
          <div>
            {reading.map((b) => {
              if (editingId === b.id) {
                return (
                  <BookEditor key={b.id} book={b} allLabels={allLabels}
                    onSave={(patch) => { updateBook(b.id, patch); setEditingId(null); }}
                    onCancel={() => setEditingId(null)}
                    onDelete={() => { if (confirm(`Delete "${b.title}"?`)) { deleteBook(b.id); setEditingId(null); } }}
                    onAttachmentsChange={(next) => updateBook(b.id, { attachments: next })}
                  />
                );
              }
              const pct = b.totalPages ? Math.min(100, (b.currentPage / b.totalPages) * 100) : 0;
              const attCount = (b.attachments || []).length;
              return (
                <div
                  key={b.id}
                  draggable
                  onDragStart={onDragStart(b)}
                  onDragEnd={onDragEnd}
                  style={{ opacity: dragBookId === b.id ? 0.4 : 1 }}
                  className="group py-4 border-b border-paper-400 grid grid-cols-[16px_40px_1fr_auto] gap-3 cursor-grab active:cursor-grabbing"
                >
                  <GripVertical className="w-3 h-3 text-ink-300 opacity-0 group-hover:opacity-100 self-center transition" />
                  <div className="w-10 h-12 flex items-center justify-center text-oxblood-400 border border-oxblood-100" style={{ background: 'rgba(245,201,185,.2)' }}>
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display italic text-[18px] text-ink truncate">{b.title}</div>
                    {b.author && <div className="text-[13px] text-ink-500 truncate">{b.author}</div>}
                    <LabelChipsRow labels={b.labels} />
                    <div className="font-mono text-[11px] text-ink-300 mt-1 tabular-nums flex items-center gap-2">
                      <span>page {b.currentPage}{b.totalPages ? ` / ${b.totalPages}` : ''} · {b.dailyGoalPages} pages/day</span>
                      <AttachmentCountBadge count={attCount} />
                    </div>
                    {b.totalPages && (
                      <div className="mt-2 h-px bg-paper-400 relative overflow-hidden">
                        <div className="absolute top-0 left-0 h-px bg-oxblood-500" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                    {b.why && (
                      <div className="mt-2 text-[12px] font-body italic text-ink-500 flex items-start gap-1.5">
                        <Target className="w-3 h-3 mt-0.5 flex-shrink-0 text-ink-300" />
                        <span>{b.why}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition self-start">
                    <button onClick={() => setEditingId(b.id)} title="Edit" className="p-1 text-ink-300 hover:text-ink"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => finishBook(b.id)} title="Mark finished" className="p-1 text-ink-300 hover:text-oxblood-500"><Check className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Backlog */}
      <section
        onDragOver={onSectionDragOver('backlog')}
        onDrop={onSectionDrop('backlog')}
        style={sectionStyle('backlog')}
      >
        <h2 className="font-display italic text-[20px] text-ink mb-3">
          Backlog <span className="text-ink-300">({backlog.length}{activeLabels.length > 0 ? ` of ${totalBacklog}` : ''})</span>
        </h2>
        {backlog.length === 0 ? (
          <p className="font-body italic text-[13px] text-ink-300">
            {activeLabels.length > 0
              ? 'Nothing in backlog matches.'
              : (isDragging ? '↓ drop here to move to backlog' : 'Nothing waiting. Add books you want to read.')}
          </p>
        ) : (
          <div>
            {backlog.map((b) => {
              if (editingId === b.id) {
                return (
                  <BookEditor key={b.id} book={b} allLabels={allLabels}
                    onSave={(patch) => { updateBook(b.id, patch); setEditingId(null); }}
                    onCancel={() => setEditingId(null)}
                    onDelete={() => { if (confirm(`Delete "${b.title}"?`)) { deleteBook(b.id); setEditingId(null); } }}
                    onAttachmentsChange={(next) => updateBook(b.id, { attachments: next })}
                  />
                );
              }
              const attCount = (b.attachments || []).length;
              return (
                <div
                  key={b.id}
                  draggable
                  onDragStart={onDragStart(b)}
                  onDragEnd={onDragEnd}
                  style={{ opacity: dragBookId === b.id ? 0.4 : 1 }}
                  className="group py-3 border-b border-paper-300/60 flex items-center gap-3 cursor-grab active:cursor-grabbing"
                >
                  <GripVertical className="w-3 h-3 text-ink-300 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
                  <BookOpen className="w-3.5 h-3.5 text-ink-300 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] text-ink truncate flex items-center gap-2">
                      <span className="truncate">{b.title}</span>
                      <AttachmentCountBadge count={attCount} />
                    </div>
                    {b.author && <div className="font-display italic text-[12px] text-ink-300 truncate">{b.author}</div>}
                    <LabelChipsRow labels={b.labels} />
                  </div>
                  <button onClick={() => setEditingId(b.id)} title="Edit" className="opacity-0 group-hover:opacity-100 p-1 text-ink-300 hover:text-ink transition"><Edit2 className="w-3 h-3" /></button>
                  <button onClick={() => startReading(b.id)} className="font-display italic text-[13px] text-oxblood-500 hover:text-oxblood-600 flex items-center gap-1">
                    start <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Finished */}
      {(finished.length > 0 || (activeLabels.length > 0 && totalFinished > 0) || isDragging) && (
        <section
          onDragOver={onSectionDragOver('done')}
          onDrop={onSectionDrop('done')}
          style={sectionStyle('done')}
        >
          <h2 className="font-display italic text-[20px] text-ink mb-3">
            Finished <span className="text-ink-300">({finished.length}{activeLabels.length > 0 ? ` of ${totalFinished}` : ''})</span>
          </h2>
          {finished.length === 0 ? (
            <p className="font-body italic text-[13px] text-ink-300">
              {isDragging ? '↓ drop here to mark finished' : 'No finished books in this category.'}
            </p>
          ) : (
            <div>
              {finished.map((b) => {
                const attCount = (b.attachments || []).length;
                return (
                  <div
                    key={b.id}
                    draggable
                    onDragStart={onDragStart(b)}
                    onDragEnd={onDragEnd}
                    style={{ opacity: dragBookId === b.id ? 0.4 : 1 }}
                    className="group py-2 border-b border-paper-300/60 flex items-center gap-2 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-3 h-3 text-ink-300 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
                    <Check className="w-3.5 h-3.5 text-oxblood-400 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <span className="text-[14px] text-ink-300 line-through block truncate">{b.title}</span>
                      <LabelChipsRow labels={b.labels} />
                    </div>
                    <AttachmentCountBadge count={attCount} />
                    {b.author && <span className="font-display italic text-[12px] text-ink-300 truncate">{b.author}</span>}
                    <button onClick={() => returnToBacklog(b.id)} className="opacity-0 group-hover:opacity-100 font-display italic text-[12px] text-ink-300 hover:text-oxblood-500 transition">re-read</button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
