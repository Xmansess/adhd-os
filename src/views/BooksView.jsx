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
    <div className="bg-white rounded-2xl border-2 border-orange-300 shadow-sm p-4 space-y-2">
      <input type="text" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm" />
      <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author (optional)" className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm" />
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">Total pages</label>
          <input type="number" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} placeholder="—" className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-300 text-sm tabular-nums" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">On page</label>
          <input type="number" value={currentPage} onChange={(e) => setCurrentPage(e.target.value)} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm tabular-nums" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">Per day</label>
          <input type="number" value={dailyGoalPages} onChange={(e) => setDailyGoalPages(e.target.value)} className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 text-sm tabular-nums" />
        </div>
      </div>
      <div>
        <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold flex items-center gap-1 mb-1">
          <Target className="w-3 h-3" /> Why I'm reading this
        </label>
        <textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} placeholder="What you'll get from finishing it." className="w-full px-3 py-2 bg-stone-50 rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm resize-none" />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium">Save</button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
        {onDelete && (
          <button onClick={onDelete} className="px-3 py-2 text-rose-500 hover:text-rose-700 text-sm"><Trash2 className="w-4 h-4" /></button>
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> Books
        </h2>
        {!showAdd && (
          <button onClick={() => setShowAdd(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
            <Plus className="w-4 h-4" /> Add book
          </button>
        )}
      </div>

      {showAdd && (
        <BookEditor
          book={{ title: '', author: '', totalPages: null, currentPage: 0, dailyGoalPages: 10, why: '' }}
          onSave={(patch) => {
            addBook(patch);
            setShowAdd(false);
          }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {/* Reading now */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs uppercase tracking-wider text-stone-500 font-semibold">Reading now ({reading.length})</h3>
        </div>
        {reading.length === 0 ? (
          <div className="bg-white/50 rounded-2xl border border-dashed border-stone-200 p-6 text-center">
            <BookOpen className="w-6 h-6 text-stone-300 mx-auto" />
            <p className="text-stone-500 text-sm mt-2">Not reading anything right now.</p>
            <p className="text-stone-400 text-xs mt-1">Move one from your backlog and Today will start nudging you.</p>
          </div>
        ) : (
          <div className="space-y-2">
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
                <div key={b.id} className="bg-white rounded-2xl border border-stone-200 p-4 group">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-12 rounded-md bg-gradient-to-br from-orange-200 to-amber-300 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-stone-800 truncate">{b.title}</div>
                      {b.author && <div className="text-xs text-stone-500 truncate">{b.author}</div>}
                      <div className="text-xs text-stone-400 mt-1 tabular-nums">
                        Page {b.currentPage}{b.totalPages ? ` / ${b.totalPages}` : ''} · {b.dailyGoalPages} pages/day
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button onClick={() => setEditingId(b.id)} title="Edit" className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => finishBook(b.id)} title="Mark finished" className="p-1.5 hover:bg-emerald-50 rounded-lg text-stone-400 hover:text-emerald-600 transition"><Check className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  {b.totalPages && (
                    <div className="mt-3 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  {b.why && (
                    <div className="mt-2 text-xs text-stone-500 italic flex items-start gap-1.5">
                      <Target className="w-3 h-3 mt-0.5 flex-shrink-0 text-stone-400" />
                      <span>{b.why}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Backlog */}
      <section>
        <h3 className="text-xs uppercase tracking-wider text-stone-500 font-semibold mb-3">Backlog ({backlog.length})</h3>
        {backlog.length === 0 ? (
          <div className="text-center text-xs text-stone-400 py-4">Nothing waiting. Add books you want to read.</div>
        ) : (
          <div className="space-y-2">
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
                <div key={b.id} className="bg-white rounded-2xl border border-stone-200 p-3 flex items-center gap-3 group">
                  <div className="w-8 h-10 rounded-md bg-stone-100 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-stone-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-stone-700 truncate">{b.title}</div>
                    {b.author && <div className="text-xs text-stone-400 truncate">{b.author}</div>}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditingId(b.id)} title="Edit" className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => startReading(b.id)} className="text-xs px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg font-medium transition flex items-center gap-1">
                      Start <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Finished */}
      {finished.length > 0 && (
        <section>
          <h3 className="text-xs uppercase tracking-wider text-stone-500 font-semibold mb-3">Finished ({finished.length})</h3>
          <div className="space-y-1">
            {finished.map((b) => (
              <div key={b.id} className="bg-white/60 rounded-xl border border-stone-200 px-3 py-2 flex items-center gap-2 group">
                <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                <span className="text-sm text-stone-600 line-through flex-1 truncate">{b.title}</span>
                {b.author && <span className="text-xs text-stone-400 truncate">{b.author}</span>}
                <button onClick={() => returnToBacklog(b.id)} className="opacity-0 group-hover:opacity-100 text-xs text-stone-400 hover:text-orange-600 transition">Re-read</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
