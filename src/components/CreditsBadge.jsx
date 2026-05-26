import { useEffect, useRef, useState } from 'react';
import { CheckSquare, Repeat, Banknote, Wallet, Coins, Info, X, Sparkles, Dumbbell } from 'lucide-react';
import { breakdownToday, CREDIT_SOURCES } from '../lib/credits';

const SOURCE_ICON = {
  tasks:    CheckSquare,
  workouts: Dumbbell,
  habits:   Repeat,
  sideGig:  Coins,
  income:   Banknote,
  expense:  Wallet,
};

// Pocket Notebook credits badge.
//
// Three jobs:
//   1. Show today's earnings + lifetime total at a glance.
//   2. On click, open a popover that explains where credits come from and
//      lists today's per-source counts.
//   3. Pulse + show a floating "+N" when the total ticks up, so completing
//      something feels rewarding.
//
// Inputs:
//   credits     — { total, today, breakdown } from computeCredits()
//   habits, tasks, transactions — passed through for the per-source breakdown
export default function CreditsBadge({ credits, habits, tasks, transactions, workouts }) {
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState(null); // { amount, ts } or null
  const prevTotalRef = useRef(credits.total);
  const popRef = useRef(null);

  // Detect total increases and trigger the floating "+N" toast + ring pulse.
  useEffect(() => {
    const prev = prevTotalRef.current;
    if (credits.total > prev) {
      const delta = credits.total - prev;
      setPulse({ amount: delta, ts: Date.now() });
      const t = setTimeout(() => setPulse(null), 1400);
      prevTotalRef.current = credits.total;
      return () => clearTimeout(t);
    }
    prevTotalRef.current = credits.total;
  }, [credits.total]);

  // Close the popover when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  const rows = breakdownToday(habits || [], tasks || [], transactions || [], workouts || []);

  return (
    <div className="relative" ref={popRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2.5 px-3 py-2 pn-card text-left transition hover:bg-paper-50 relative"
        title="Click for the credit breakdown"
      >
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 font-display italic font-semibold text-paper text-sm relative ${pulse ? 'credits-pulse' : ''}`}
          style={{
            background: 'radial-gradient(circle, var(--pn-accent) 0%, #5a1f0c 100%)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)',
          }}
        >
          C
        </div>
        <div className="leading-tight">
          <div className="font-mono text-[13px] text-ink tabular-nums">
            {credits.total.toLocaleString()}
            <span className="font-display italic text-ink-300 text-[11px] ml-1">credits</span>
          </div>
          {credits.today > 0 && (
            <div className="font-display italic text-[11px] text-oxblood-500 leading-none">+{credits.today} today</div>
          )}
        </div>

        {/* Floating "+N" toast over the seal — fades up and out. */}
        {pulse && (
          <span
            key={pulse.ts}
            className="absolute -top-3 left-1 font-display italic text-oxblood-500 text-[15px] pointer-events-none credits-toast flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            +{pulse.amount}
          </span>
        )}
      </button>

      {/* Popover */}
      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-30 w-72 pn-card p-4 shadow-lg"
          style={{ background: 'var(--pn-paper-50, #fdfaf2)' }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="font-display italic text-[15px] text-ink">Today's credits</div>
            <button onClick={() => setOpen(false)} className="text-ink-300 hover:text-ink"><X className="w-3 h-3" /></button>
          </div>

          {rows.length === 0 ? (
            <p className="font-body italic text-[12px] text-ink-500">
              Nothing logged today yet. Complete a task, mark a habit, or log money to earn credits.
            </p>
          ) : (
            <div className="space-y-1.5">
              {rows.map((r) => {
                const Icon = SOURCE_ICON[r.key];
                const earned = r.count * r.value;
                return (
                  <div key={r.key} className="flex items-center gap-2 text-[12px]">
                    <Icon className="w-3 h-3 text-ink-300 flex-shrink-0" />
                    <span className="text-ink flex-1">
                      {r.count} {r.label}
                    </span>
                    <span className="font-mono text-ink-500 tabular-nums">
                      ×{r.value}
                    </span>
                    <span className="font-display italic text-oxblood-500 w-10 text-right">
                      +{earned}
                    </span>
                  </div>
                );
              })}
              <div className="pn-hr-dashed my-2" />
              <div className="flex items-center text-[12px]">
                <span className="text-ink flex-1 font-display italic">Today</span>
                <span className="font-mono text-oxblood-500 tabular-nums font-semibold">+{credits.today}</span>
              </div>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-paper-300/60">
            <div className="eyebrow flex items-center gap-1.5 mb-1.5">
              <Info className="w-3 h-3" /> how credits work
            </div>
            <ul className="space-y-0.5 text-[11px] text-ink-500">
              {CREDIT_SOURCES.map((s) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className="flex-1">{s.label}</span>
                  <span className="font-mono tabular-nums">+{s.value}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 font-body italic text-[11px] text-ink-300">
              Credits are auto-calculated from your activity. Nothing to maintain — just keep going.
            </p>
          </div>

          <div className="mt-3 pt-2 border-t border-paper-300/60 font-mono text-[10px] text-ink-300 tabular-nums flex justify-between">
            <span>all-time</span>
            <span>{credits.total.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
