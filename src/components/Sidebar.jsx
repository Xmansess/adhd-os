import {
  Sun, Zap, BookOpen, Compass, Repeat, Wallet, FileText, Settings as SettingsIcon, Trash2, Dumbbell,
} from 'lucide-react';

// Grouped navigation. The 11 flat tabs are chunked into labeled sections so the
// rail reads as a few clusters, not a long list — easier on a working memory that
// fills fast. Everything stays one click away (no hidden submenus): out of sight
// is out of mind for an ADHD brain, so we group rather than bury.
const GROUPS = [
  { header: 'Today',   items: [
    { id: 'today', icon: Sun, label: 'Do' },
    { id: 'focus', icon: Zap, label: 'Focus' },
  ] },
  { header: 'Plan',    items: [
    { id: 'plan',   icon: Compass, label: 'Plan' },
    { id: 'habits', icon: Repeat,  label: 'Habits' },
  ] },
  { header: 'Library', items: [
    { id: 'books', icon: BookOpen, label: 'Books' },
    { id: 'train', icon: Dumbbell, label: 'Train' },
    { id: 'money', icon: Wallet,   label: 'Money' },
    { id: 'notes', icon: FileText, label: 'Notes' },
  ] },
  { header: null,      items: [
    { id: 'trash',    icon: Trash2,       label: 'Trash' },
    { id: 'settings', icon: SettingsIcon, label: 'Settings' },
  ] },
];

export default function Sidebar({ tab, setTab, focusActive }) {
  return (
    <aside
      className="hidden md:flex fixed left-0 top-0 bottom-0 w-56 z-20 flex-col"
      style={{
        background: 'linear-gradient(180deg, #f6efe1 0%, #efe4cb 100%)',
        borderRight: '1px solid var(--tw-paper-400, #d5c8aa)',
      }}
    >
      <div className="px-5 pt-7 pb-3 border-b border-paper-400/60">
        <div className="font-display italic text-2xl font-semibold text-ink leading-tight">ADHD OS</div>
        <div className="font-body italic text-[11px] text-ink-300 tracking-wide mt-1">a notebook for your day</div>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-3">
        {GROUPS.map((group, gi) => (
          <div key={gi} className="space-y-0.5">
            {group.header && (
              <div className="px-3 pt-1 pb-1 eyebrow">{group.header}</div>
            )}
            {group.items.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const pulse = t.id === 'focus' && focusActive && !active;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`w-full flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-notebook transition group relative ${
                    active ? 'text-oxblood-500 font-medium' : 'text-ink-500 hover:text-ink'
                  }`}
                  style={active ? { background: 'rgba(124, 45, 18, 0.07)' } : {}}
                >
                  {active && (
                    <span className="absolute left-0 top-1 bottom-1 w-[2px] bg-oxblood-500" />
                  )}
                  <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${pulse ? 'animate-pulse text-oxblood-400' : ''}`} />
                  <span className={`font-display text-[17px] tracking-[.01em] truncate ${active ? 'italic' : ''}`}>{t.label}</span>
                  {active && (
                    <span className="font-mono text-[10px] text-oxblood-400 ml-auto">●</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="px-5 py-3 border-t border-paper-400/60 font-body italic text-[11px] text-ink-300 tracking-wide">
        — stay kind to future-you
      </div>
    </aside>
  );
}
