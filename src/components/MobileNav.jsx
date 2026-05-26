import { useState, useEffect } from 'react';
import {
  Sun, Zap, BookOpen, GraduationCap, Repeat, Folder, Wallet, FileText,
  Settings as SettingsIcon, Trash2, Dumbbell, MoreHorizontal, X,
} from 'lucide-react';

// Bottom-fixed nav for phones. Five primary cells, plus a "More" cell that
// opens a sheet listing the remaining tabs. Hidden at >= md (Sidebar takes
// over). The PRIMARY set is opinionated for an ADHD daily-driver:
//   Do, Habits, Train, Focus, More.

const PRIMARY = [
  { id: 'today',  icon: Sun,      label: 'Do' },
  { id: 'habits', icon: Repeat,   label: 'Habits' },
  { id: 'train',  icon: Dumbbell, label: 'Train' },
  { id: 'focus',  icon: Zap,      label: 'Focus' },
];

const SECONDARY = [
  { id: 'books',     icon: BookOpen,      label: 'Books' },
  { id: 'education', icon: GraduationCap, label: 'Education' },
  { id: 'projects',  icon: Folder,        label: 'Projects' },
  { id: 'money',     icon: Wallet,        label: 'Money' },
  { id: 'notes',     icon: FileText,      label: 'Notes' },
  { id: 'trash',     icon: Trash2,        label: 'Trash' },
  { id: 'settings',  icon: SettingsIcon,  label: 'Settings' },
];

// Build the full set so we can recognize the active tab anywhere.
const ALL = [...PRIMARY, ...SECONDARY];

export default function MobileNav({ tab, setTab, focusActive }) {
  const [moreOpen, setMoreOpen] = useState(false);

  // Auto-close the sheet when the user picks something.
  useEffect(() => {
    if (moreOpen && PRIMARY.some((p) => p.id === tab)) setMoreOpen(false);
  }, [tab, moreOpen]);

  // If the active tab is one of the secondary ones, highlight the "More" cell.
  const activeIsSecondary = SECONDARY.some((s) => s.id === tab);

  return (
    <>
      {/* Bottom-fixed icon bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-paper-400 grid grid-cols-5"
        style={{
          background: 'linear-gradient(180deg, #f6efe1 0%, #efe4cb 100%)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {PRIMARY.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          const pulse = t.id === 'focus' && focusActive && !active;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 transition relative ${active ? 'text-oxblood-500' : 'text-ink-500'}`}
            >
              {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-oxblood-500" />}
              <Icon className={`w-5 h-5 ${pulse ? 'animate-pulse text-oxblood-400' : ''}`} />
              <span className={`font-display text-[10px] ${active ? 'italic' : ''}`}>{t.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 transition relative ${activeIsSecondary ? 'text-oxblood-500' : 'text-ink-500'}`}
        >
          {activeIsSecondary && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-oxblood-500" />}
          <MoreHorizontal className="w-5 h-5" />
          <span className={`font-display text-[10px] ${activeIsSecondary ? 'italic' : ''}`}>More</span>
        </button>
      </nav>

      {/* More sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-ink/40" />
          <div
            className="relative w-full border-t-2 border-oxblood-100"
            style={{
              background: 'linear-gradient(180deg, #fdfaf2 0%, #f3e9cf 100%)',
              paddingBottom: 'env(safe-area-inset-bottom, 12px)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 flex items-center justify-between border-b border-paper-400">
              <div className="font-display italic text-[18px] text-ink">All tabs</div>
              <button onClick={() => setMoreOpen(false)} className="p-1 text-ink-300 hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 p-4">
              {SECONDARY.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => { setTab(t.id); setMoreOpen(false); }}
                    className={`flex flex-col items-center justify-center gap-1 py-3 rounded-notebook transition ${active ? 'bg-oxblood-50 text-oxblood-500' : 'text-ink hover:bg-paper-200/40'}`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className={`font-display text-[11px] ${active ? 'italic' : ''}`}>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
