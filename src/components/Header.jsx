import { formatTime, formatDate, getGreeting, getDayProgress } from '../lib/helpers';

export default function Header({ now }) {
  const progress = getDayProgress(now);
  return (
    <header className="relative">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <div className="eyebrow">{getGreeting()}</div>
          <h1 className="font-display text-[44px] font-medium leading-none tracking-tight text-ink mt-1.5">
            {formatDate(now).split(', ')[0]},{' '}
            <span className="italic font-normal">{formatDate(now).split(', ')[1]}</span>
          </h1>
        </div>
        <div className="font-mono text-2xl text-ink-500 tabular-nums">{formatTime(now)}</div>
      </div>

      {/* Hairline day-progress bar — calendar margin style */}
      <div className="mt-6">
        <div className="relative h-px bg-paper-400">
          {/* progress fill */}
          <div
            className="absolute top-0 left-0 h-px bg-oxblood-500"
            style={{ width: `${progress * 100}%` }}
          />
          {/* current-time diamond marker */}
          <div
            className="absolute -top-1.5 text-oxblood-500 text-[8px] leading-none"
            style={{ left: `calc(${progress * 100}% - 4px)` }}
          >
            ◆
          </div>
        </div>
        <div className="flex justify-between mt-1.5 font-mono text-[10px] text-ink-300 tracking-[.15em] uppercase">
          <span>6am</span>
          <span>noon</span>
          <span>10pm</span>
        </div>
      </div>
    </header>
  );
}
