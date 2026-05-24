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
    <aside className="fixed left-0 top-0 bottom-0 w-56 bg-white border-r border-stone-200 z-20 flex flex-col">
      <div className="px-5 pt-5 pb-3 border-b border-stone-100">
        <div className="text-xs uppercase tracking-widest text-stone-400 font-semibold">ADHD OS</div>
        <div className="text-sm text-stone-500 mt-0.5">Your operating system</div>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const pulse = t.id === 'focus' && focusActive && !active;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition text-sm font-medium ${
                active
                  ? 'bg-orange-50 text-orange-700'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${pulse ? 'animate-pulse text-orange-500' : ''}`} />
              <span className="truncate">{t.label}</span>
              {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-orange-500" />}
            </button>
          );
        })}
      </nav>
      <div className="px-5 py-3 border-t border-stone-100 text-[10px] text-stone-400 uppercase tracking-wider">
        Stay kind to future-you.
      </div>
    </aside>
  );
}
