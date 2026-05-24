import { formatTime, formatDate, getGreeting, getDayProgress } from '../lib/helpers';

export default function Header({ now }) {
  const progress = getDayProgress(now);
  return (
    <header>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-stone-400 font-medium">{getGreeting()}</div>
          <div className="text-2xl font-semibold text-stone-800 mt-0.5">{formatDate(now)}</div>
        </div>
        <div className="text-2xl font-light text-stone-500 tabular-nums">{formatTime(now)}</div>
      </div>
      <div className="mt-4 relative">
        <div className="h-1 bg-stone-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all duration-1000"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <div className="flex justify-between mt-1 text-[10px] text-stone-400 uppercase tracking-wider">
          <span>6am</span>
          <span>noon</span>
          <span>10pm</span>
        </div>
      </div>
    </header>
  );
}
