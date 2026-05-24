import {
  Sun, Inbox, Zap, BookOpen, GraduationCap, Repeat, Folder, Wallet, FileText, Settings as SettingsIcon,
} from 'lucide-react';

const TABS = [
  { id: 'today',     icon: Sun,            label: 'Today' },
  { id: 'inbox',     icon: Inbox,          label: 'Inbox' },
  { id: 'focus',     icon: Zap,            label: 'Focus' },
  { id: 'books',     icon: BookOpen,       label: 'Books' },
  { id: 'education', icon: GraduationCap,  label: 'Education' },
  { id: 'habits',    icon: Repeat,         label: 'Habits' },
  { id: 'projects',  icon: Folder,         label: 'Projects' },
  { id: 'money',     icon: Wallet,         label: 'Money' },
  { id: 'notes',     icon: FileText,       label: 'Notes' },
  { id: 'settings',  icon: SettingsIcon,   label: 'Settings' },
];

export default function Sidebar({ tab, setTab, focusActive }) {
  return (
    <aside
      className="fixed left-0 top-0 bottom-0 w-56 z-20 flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #f6efe1 0%, #efe4cb 100%)',
        borderRight: '1px solid var(--tw-paper-400, #d5c8aa)',
      }}
    >
      <div className="px-5 pt-7 pb-3 border-b border-paper-400/60">
        <div className="font-display italic text-2xl font-semibold text-ink leading-tight">ADHD OS</div>
        <div className="font-body italic text-[11px] text-ink-300 tracking-wide mt-1">a notebook for your day</div>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {TABS.map((t, i) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const pulse = t.id === 'focus' && focusActive && !active;
          const num = String(i + 1).padStart(2, '0');
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full flex items-baseline gap-3 px-2 py-1.5 rounded-notebook transition group ${
                active
                  ? 'text-oxblood-500'
                  : 'text-ink-500 hover:text-ink'
              }`}
            >
              <span className="font-mono text-[10px] text-ink-300 w-5 flex-shrink-0">{num}</span>
              <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${pulse ? 'animate-pulse text-oxblood-400' : ''}`} />
              <span className="font-display text-[17px] tracking-[.01em] truncate">{t.label}</span>
              {active && (
                <span className="flex-1 ml-1 border-b border-oxblood-500 self-end mb-1.5" />
              )}
            </button>
          );
        })}
      </nav>
      <div className="px-5 py-3 border-t border-paper-400/60 font-body italic text-[11px] text-ink-300 tracking-wide">
        — stay kind to future-you
      </div>
    </aside>
  );
}
