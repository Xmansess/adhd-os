import { useMemo, useState } from 'react';
import {
  Trash2, RotateCcw, X, Inbox, FileText, BookOpen, GraduationCap, Repeat,
  Folder, Wallet, ShoppingBag, Bell, Tag, Music, Dumbbell, AlertCircle,
} from 'lucide-react';

const KIND_LABEL = {
  task:        'Task',
  note:        'Note',
  book:        'Book',
  habit:       'Habit',
  project:     'Project',
  goal:        'Goal (with sub-goals)',
  subgoal:     'Sub-goal',
  transaction: 'Transaction',
  recurring:   'Fixed cost',
  wishlist:    'Wishlist item',
  category:    'Budget category',
  playlist:    'Playlist',
  workout:     'Workout session',
};

const KIND_ICON = {
  task:        Inbox,
  note:        FileText,
  book:        BookOpen,
  habit:       Repeat,
  project:     Folder,
  goal:        GraduationCap,
  subgoal:     GraduationCap,
  transaction: Wallet,
  recurring:   Bell,
  wishlist:    ShoppingBag,
  category:    Tag,
  playlist:    Music,
  workout:     Dumbbell,
};

// Human-readable preview of a trash entry's payload.
function previewOf(entry) {
  const p = entry.payload || {};
  switch (entry.kind) {
    case 'task':        return p.text || '—';
    case 'note':        return p.title || (p.body ? p.body.slice(0, 60) : '—');
    case 'book':        return p.title || '—';
    case 'habit':       return p.name || '—';
    case 'project':     return `${p.emoji || '📁'} ${p.name || '—'}`;
    case 'goal':        return p.title || '—';
    case 'subgoal':     return p.title || '—';
    case 'transaction': return `${p.note || (p.type === 'expense' ? 'Expense' : 'Income')} · ${p.amount ?? ''}`;
    case 'recurring':   return `${p.name || '—'} · ${p.amount ?? ''}`;
    case 'wishlist':    return `${p.name || '—'} · ${p.amount ?? ''}`;
    case 'category':    return `${p.emoji || ''} ${p.name || '—'}`;
    case 'playlist':    return `${p.name || '—'} (${p.tracks?.length || 0} tracks)`;
    case 'workout':     return `${p.routineKey || '—'} · ${p.routineDay ? 'Day ' + p.routineDay : ''}${p.completedAt ? ' · done' : ''}`;
    default:            return '—';
  }
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Days/hours remaining before auto-purge.
function timeToPurge(deletedAt) {
  const remainingMs = Math.max(0, SEVEN_DAYS_MS - (Date.now() - (deletedAt || 0)));
  const days = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days >= 1) return `${days}d ${hours}h`;
  const minutes = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
  if (hours >= 1) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function TrashView({ trash, restoreFromTrash, purgeFromTrash, emptyTrash, goals }) {
  const [filter, setFilter] = useState('all');

  // Group by kind, but display sorted by most recently deleted first.
  const sorted = useMemo(
    () => [...(trash || [])].sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0)),
    [trash],
  );

  const counts = useMemo(() => {
    const m = {};
    (trash || []).forEach((e) => { m[e.kind] = (m[e.kind] || 0) + 1; });
    return m;
  }, [trash]);

  const filtered = filter === 'all' ? sorted : sorted.filter((e) => e.kind === filter);
  const kinds = Object.keys(counts).sort();

  // For subgoal restore: verify the parent goal still exists.
  const canRestore = (entry) => {
    if (entry.kind !== 'subgoal') return true;
    const goalId = entry.context?.goalId;
    return goalId && (goals || []).some((g) => g.id === goalId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <Trash2 className="w-5 h-5 text-oxblood-500" /> Trash
        </h1>
        {(trash || []).length > 0 && (
          <button
            onClick={() => { if (confirm(`Permanently delete all ${trash.length} item(s)? This can't be undone.`)) emptyTrash(); }}
            className="font-display italic text-[13px] text-ink-300 hover:text-oxblood-500 transition flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> empty trash
          </button>
        )}
      </div>

      <p className="text-[12px] text-ink-500 italic">
        Anything you delete in the app lands here for 7 days. After that it's permanently gone.
        Hover an item to restore it or delete it right now.
      </p>

      {(trash || []).length === 0 ? (
        <div className="pn-card px-6 py-10 text-center">
          <Trash2 className="w-6 h-6 text-ink-300 mx-auto" />
          <p className="font-display italic text-[15px] text-ink mt-2">Trash is empty.</p>
          <p className="text-[12px] text-ink-300 mt-1 italic">Deleted items appear here for a week, just in case.</p>
        </div>
      ) : (
        <>
          {/* Kind filter chips */}
          {kinds.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setFilter('all')}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-display italic transition ${filter === 'all' ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
              >
                all · {trash.length}
              </button>
              {kinds.map((k) => (
                <button
                  key={k}
                  onClick={() => setFilter(k)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-display italic transition ${filter === k ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 text-ink-500 hover:text-ink hover:border-ink'}`}
                >
                  {KIND_LABEL[k] || k} · {counts[k]}
                </button>
              ))}
            </div>
          )}

          <div>
            {filtered.map((entry) => {
              const Icon = KIND_ICON[entry.kind] || Trash2;
              const restorable = canRestore(entry);
              return (
                <div key={entry.id} className="group py-3 border-b border-paper-300/60 flex items-start gap-3">
                  <Icon className="w-3.5 h-3.5 text-ink-300 flex-shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] text-ink truncate">{previewOf(entry)}</div>
                    <div className="flex items-center gap-3 mt-0.5 font-mono text-[10px] text-ink-300 tabular-nums">
                      <span>{KIND_LABEL[entry.kind] || entry.kind}</span>
                      <span>·</span>
                      <span>deleted {new Date(entry.deletedAt).toLocaleString()}</span>
                      <span>·</span>
                      <span className={timeToPurge(entry.deletedAt).startsWith('0d') || !timeToPurge(entry.deletedAt).includes('d') ? 'text-oxblood-500' : ''}>
                        {timeToPurge(entry.deletedAt)} until auto-purge
                      </span>
                    </div>
                    {entry.kind === 'subgoal' && !restorable && (
                      <div className="mt-1 text-[11px] italic text-oxblood-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Parent goal no longer exists. Can only purge.
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    {restorable && (
                      <button
                        onClick={() => restoreFromTrash(entry.id)}
                        title="Restore"
                        className="p-1.5 text-ink-300 hover:text-oxblood-500 transition flex items-center gap-1 font-display italic text-[12px] not-italic"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => { if (confirm('Permanently delete this item? Can\'t be undone.')) purgeFromTrash(entry.id); }}
                      title="Delete permanently"
                      className="p-1.5 text-ink-300 hover:text-oxblood-500 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
