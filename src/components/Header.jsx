import { formatTime, formatDate, getGreeting, parseHM } from '../lib/helpers';
import CreditsBadge from './CreditsBadge';
import SyncStatusDot from './SyncStatusDot';

export default function Header({ now, credits, timeBlocks, habits, tasks, transactions, workouts, setTab }) {
  // Derive the day-progress span from the user's configured time blocks.
  // Falls back to 6am→10pm if no blocks are set.
  const sortedBlocks = [...(timeBlocks || [])].filter((b) => parseHM(b.start) !== null && parseHM(b.end) !== null);
  sortedBlocks.sort((a, b) => parseHM(a.start) - parseHM(b.start));

  const spanStartMin = sortedBlocks.length ? parseHM(sortedBlocks[0].start) : 6 * 60;
  const spanEndMin   = sortedBlocks.length ? parseHM(sortedBlocks[sortedBlocks.length - 1].end) : 22 * 60;
  const spanLen = Math.max(1, spanEndMin - spanStartMin);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const progress = Math.max(0, Math.min(1, (nowMin - spanStartMin) / spanLen));

  const fmtLabel = (mins) => {
    const h = Math.floor(mins / 60);
    const ampm = h >= 12 ? 'pm' : 'am';
    const h12 = h % 12 || 12;
    return `${h12}${ampm}`;
  };

  const midMin = Math.round(spanStartMin + spanLen / 2);

  return (
    <header className="relative">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="eyebrow">{getGreeting()}</div>
          <h1 className="font-display text-[28px] md:text-[44px] font-medium leading-tight md:leading-none tracking-tight text-ink mt-1.5">
            {formatDate(now).split(', ')[0]},{' '}
            <span className="italic font-normal">{formatDate(now).split(', ')[1]}</span>
          </h1>
        </div>
        <div className="flex flex-col items-end gap-1.5 md:gap-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <SyncStatusDot setTab={setTab} />
            <div className="font-mono text-[15px] md:text-2xl text-ink-500 tabular-nums">{formatTime(now)}</div>
          </div>
          {credits && (
            <CreditsBadge
              credits={credits}
              habits={habits}
              tasks={tasks}
              transactions={transactions}
              workouts={workouts}
            />
          )}
        </div>
      </div>

      {/* Day-progress bar driven by time blocks. Hidden on small screens —
          it eats vertical real estate on phones and the same info is visible
          inside The day, in entries below. */}
      <div className="hidden md:block mt-6">
        <div className="relative h-px bg-paper-400">
          <div
            className="absolute top-0 left-0 h-px bg-oxblood-500"
            style={{ width: `${progress * 100}%` }}
          />
          <div
            className="absolute -top-1.5 text-oxblood-500 text-[8px] leading-none"
            style={{ left: `calc(${progress * 100}% - 4px)` }}
          >
            ◆
          </div>
        </div>
        <div className="flex justify-between mt-1.5 font-mono text-[10px] text-ink-300 tracking-[.15em] uppercase tabular-nums">
          <span>{fmtLabel(spanStartMin)}</span>
          <span>{fmtLabel(midMin)}</span>
          <span>{fmtLabel(spanEndMin)}</span>
        </div>
      </div>
    </header>
  );
}
