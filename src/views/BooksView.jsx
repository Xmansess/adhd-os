import { useState } from 'react';
import { BookOpen, Plus, Trash2, Check, Edit2, ChevronRight, Target } from 'lucide-react';

function BookEditor({ book, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author || '');
  const [totalPages, setTotalPages] = useState(book.totalPages ? String(book.totalPages) : '');
  const [currentPage, setCurrentPage] = useState(book.currentPage ? String(book.currentPage) : '0');
  const [dailyGoalPages, setDailyGoalPages] = useState(String(book.dailyGoalPages || 10));
  const [why, setWhy] = useState(book.why || '');

  const save = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      author: author.trim(),
      totalPages: parseInt(totalPages, 10) || null,
      currentPage: parseInt(currentPage, 10) || 0,
      dailyGoalPages: Math.max(1, parseInt(dailyGoalPages, 10) || 10),
      why: why.trim(),
    });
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
        <label className="eyebrow flex items-center gap-1 mb-1">
          <Target className="w-3 h-3" /> Why I'm reading this
        </label>
        <textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} placeholder="What you'll get from finishing it." className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-sm font-body italic resize-none" />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-oxblood-400 hover:text-oxblood-500"><Trash2 className="w-4 h-4" /></button>
        )}
      </div>
    </div>
  );
}

export default function BooksView({ books, addBook, updateBook, deleteBook, startReading, finishBook, returnToBacklog }) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const reading = books.filter((b) => b.status === 'reading');
  const backlog = books.filter((b) => b.status === 'backlog');
  const finished = books.filter((b) => b.status === 'done');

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
          book={{ title: '', author: '', totalPages: null, currentPage: 0, dailyGoalPages: 10, why: '' }}
          onSave={(patch) => { addBook(patch); setShowAdd(false); }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {/* Reading now */}
      <section>
        <h2 className="font-display italic text-[20px] text-ink mb-3">
          Currently reading <span className="text-ink-300">({reading.length})</span>
        </h2>
        {reading.length === 0 ? (
          <div className="pn-card px-6 py-6 text-center">
            <p className="font-body italic text-[14px] text-ink-500">No book in progress.</p>
            <p className="text-[12px] text-ink-300 mt-1 italic">Move one from your backlog and Today will start nudging you.</p>
          </div>
        ) : (
          <div>
            {reading.map((b) => {
              if (editingId === b.id) {
                return (
                  <BookEditor key={b.id} book={b}
                    onSave={(patch) => { updateBook(b.id, patch); setEditingId(null); }}
                    onCancel={() => setEditingId(null)}
                    onDelete={() => { if (confirm(`Delete "${b.title}"?`)) { deleteBook(b.id); setEditingId(null); } }}
                  />
                );
              }
              const pct = b.totalPages ? Math.min(100, (b.currentPage / b.totalPages) * 100) : 0;
              return (
                <div key={b.id} className="group py-4 border-b border-paper-400 grid grid-cols-[40px_1fr_auto] gap-4">
                  <div className="w-10 h-12 flex items-center justify-center text-oxblood-400 border border-oxblood-100" style={{ background: 'rgba(245,201,185,.2)' }}>
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display italic text-[18px] text-ink truncate">{b.title}</div>
                    {b.author && <div className="text-[13px] text-ink-500 truncate">{b.author}</div>}
                    <div className="font-mono text-[11px] text-ink-300 mt-1 tabular-nums">
                      page {b.currentPage}{b.totalPages ? ` / ${b.totalPages}` : ''} · {b.dailyGoalPages} pages/day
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
      <section>
        <h2 className="font-display italic text-[20px] text-ink mb-3">
          Backlog <span className="text-ink-300">({backlog.length})</span>
        </h2>
        {backlog.length === 0 ? (
          <p className="font-body italic text-[13px] text-ink-300">Nothing waiting. Add books you want to read.</p>
        ) : (
          <div>
            {backlog.map((b) => {
              if (editingId === b.id) {
                return (
                  <BookEditor key={b.id} book={b}
                    onSave={(patch) => { updateBook(b.id, patch); setEditingId(null); }}
                    onCancel={() => setEditingId(null)}
                    onDelete={() => { if (confirm(`Delete "${b.title}"?`)) { deleteBook(b.id); setEditingId(null); } }}
                  />
                );
              }
              return (
                <div key={b.id} className="group py-3 border-b border-paper-300/60 flex items-center gap-3">
                  <BookOpen className="w-3.5 h-3.5 text-ink-300 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] text-ink truncate">{b.title}</div>
                    {b.author && <div className="font-display italic text-[12px] text-ink-300 truncate">{b.author}</div>}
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
      {finished.length > 0 && (
        <section>
          <h2 className="font-display italic text-[20px] text-ink mb-3">
            Finished <span className="text-ink-300">({finished.length})</span>
          </h2>
          <div>
            {finished.map((b) => (
              <div key={b.id} className="group py-2 border-b border-paper-300/60 flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-oxblood-400 flex-shrink-0" />
                <span className="text-[14px] text-ink-300 line-through flex-1 truncate">{b.title}</span>
                {b.author && <span className="font-display italic text-[12px] text-ink-300 truncate">{b.author}</span>}
                <button onClick={() => returnToBacklog(b.id)} className="opacity-0 group-hover:opacity-100 font-display italic text-[12px] text-ink-300 hover:text-oxblood-500 transition">re-read</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
