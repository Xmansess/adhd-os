import { useState } from 'react';
import { Trophy, ChevronDown, ChevronRight } from 'lucide-react';

export default function CreditsBadge({ credits }) {
  const [expand, setExpand] = useState(false);
  return (
    <button
      onClick={() => setExpand(!expand)}
      className="w-full bg-gradient-to-br from-amber-50 via-orange-50 to-amber-50 rounded-2xl border border-amber-200 p-4 text-left transition hover:shadow-sm"
    >
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-sm flex-shrink-0">
          <Trophy className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wider text-amber-700 font-semibold">Credits earned</div>
          <div className="text-lg font-semibold text-stone-800 tabular-nums">
            {credits.total.toLocaleString()}
            {credits.today > 0 && (
              <span className="text-sm font-normal text-emerald-600 ml-2">+{credits.today} today</span>
            )}
          </div>
        </div>
        {expand ? <ChevronDown className="w-4 h-4 text-stone-400" /> : <ChevronRight className="w-4 h-4 text-stone-400" />}
      </div>
      {expand && (
        <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-3 gap-2 text-xs">
          <div className="text-center"><div className="text-stone-500">Habits</div><div className="font-semibold text-stone-800 tabular-nums">{credits.breakdown.habits}</div></div>
          <div className="text-center"><div className="text-stone-500">Tasks</div><div className="font-semibold text-stone-800 tabular-nums">{credits.breakdown.tasks}</div></div>
          <div className="text-center"><div className="text-stone-500">Money log</div><div className="font-semibold text-stone-800 tabular-nums">{credits.breakdown.money}</div></div>
        </div>
      )}
    </button>
  );
}
