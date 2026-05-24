import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

// Pocket Notebook: a small framed ledger entry, not a button-y card.
export default function CreditsBadge({ credits }) {
  const [expand, setExpand] = useState(false);
  return (
    <button
      onClick={() => setExpand(!expand)}
      className="inline-flex items-center gap-3 px-3 py-2 pn-card text-left transition hover:bg-paper-50"
    >
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 font-display italic font-semibold text-paper text-sm"
        style={{
          background: 'radial-gradient(circle, var(--pn-accent) 0%, #5a1f0c 100%)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)',
        }}
      >
        C
      </div>
      <div className="font-mono text-[13px] text-ink tabular-nums">
        {credits.total.toLocaleString()} credits
      </div>
      {credits.today > 0 && (
        <div className="font-display italic text-[13px] text-oxblood-500">+{credits.today} today</div>
      )}
      {expand ? <ChevronDown className="w-3 h-3 text-ink-300" /> : <ChevronRight className="w-3 h-3 text-ink-300" />}
      {expand && (
        <div className="ml-3 pl-3 border-l border-paper-400 font-mono text-[11px] text-ink-500 tabular-nums">
          h{credits.breakdown.habits} · t{credits.breakdown.tasks} · m{credits.breakdown.money}
        </div>
      )}
    </button>
  );
}
