import { useState } from 'react';
import { Coffee, Square, Check, Play, Timer, Shuffle, X } from 'lucide-react';
import { getActualMinutes, fmtMins } from '../lib/estimate';

export default function FocusView({ focus, now, todayTasks, tasks, startFocus, stopFocus, skipBreak, switchFocusTask, updateTask }) {
  const [duration, setDuration] = useState(25);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  // While the timer is running, lets the user pick a different task without
  // resetting the timer. The previous task's session is recorded automatically.
  const [showSwitchPicker, setShowSwitchPicker] = useState(false);

  const isRunning = focus.status === 'running';
  const isBreak = focus.status === 'break';
  const remainingMs = focus.endTime ? Math.max(0, focus.endTime - now.getTime()) : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const remainingMin = Math.floor(remainingSec / 60);
  const remainingSecPart = remainingSec % 60;
  const totalForPhase = isBreak ? 5 * 60 : focus.totalSeconds;
  const elapsed = totalForPhase - remainingSec;
  const progress = totalForPhase > 0 ? elapsed / totalForPhase : 0;

  const pinnedTask = focus.taskId ? tasks.find((t) => t.id === focus.taskId) : null;

  return (
    <div className="space-y-8">
      <h1 className="font-display italic text-[28px] text-ink">Focus</h1>

      {(isRunning || isBreak) ? (
        <div className="pn-card p-8 text-center" style={{ borderColor: isBreak ? 'var(--pn-accent-soft)' : 'var(--pn-accent)' }}>
          <div className="eyebrow flex items-center justify-center gap-1.5">
            {isBreak ? <><Coffee className="w-3 h-3" /> break</> : 'in focus'}
          </div>
          <div className="text-6xl font-mono text-ink mt-4 tabular-nums" style={{ letterSpacing: '-.02em' }}>
            {remainingMin}:{String(remainingSecPart).padStart(2, '0')}
          </div>
          <div className="mt-6 h-px bg-paper-400 relative overflow-hidden">
            <div className="absolute top-0 left-0 h-px bg-oxblood-500" style={{ width: `${progress * 100}%` }} />
          </div>
          {!isBreak && !showSwitchPicker && (
            <div className="mt-5">
              <div className="eyebrow mb-1">working on</div>
              <div className="font-display italic text-[18px] text-ink">
                {pinnedTask ? pinnedTask.text : <span className="text-ink-300">— no task pinned —</span>}
              </div>
              {pinnedTask && (pinnedTask.estimatedMinutes || getActualMinutes(pinnedTask) > 0) && (
                <div className="mt-2 font-mono text-[11px] text-ink-500 tabular-nums flex items-center justify-center gap-2">
                  <Timer className="w-3 h-3" />
                  {pinnedTask.estimatedMinutes && (
                    <span>estimate: {fmtMins(pinnedTask.estimatedMinutes)}</span>
                  )}
                  {getActualMinutes(pinnedTask) > 0 && (
                    <span>· logged so far: {fmtMins(getActualMinutes(pinnedTask))}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mid-session task switch — opens an inline picker. Picking a task
              records the current session and starts a fresh one without
              resetting the timer. */}
          {!isBreak && showSwitchPicker && (
            <div className="mt-5 text-left">
              <div className="flex items-center justify-between mb-3">
                <div className="eyebrow flex items-center gap-1.5">
                  <Shuffle className="w-3 h-3" /> Switch focus to
                </div>
                <button
                  onClick={() => setShowSwitchPicker(false)}
                  className="text-ink-300 hover:text-ink text-[12px] font-display italic flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> cancel
                </button>
              </div>
              {todayTasks.length === 0 ? (
                <p className="font-body italic text-[13px] text-ink-300 text-center py-3">No today tasks to switch to.</p>
              ) : (
                <div className="space-y-1 max-h-72 overflow-y-auto">
                  {todayTasks.map((t) => {
                    const isCurrent = t.id === focus.taskId;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          if (isCurrent) { setShowSwitchPicker(false); return; }
                          switchFocusTask?.(t.id);
                          setShowSwitchPicker(false);
                        }}
                        disabled={isCurrent}
                        className={`w-full text-left px-3 py-2 border rounded-notebook transition ${
                          isCurrent
                            ? 'border-paper-400 bg-paper-100/60 cursor-default'
                            : 'border-paper-400 hover:border-ink hover:bg-paper-100/40'
                        }`}
                      >
                        <span className={`text-[14px] ${isCurrent ? 'text-ink-300 italic' : 'text-ink'}`}>{t.text}</span>
                        {isCurrent && (
                          <span className="ml-2 font-mono text-[10px] uppercase tracking-[.15em] text-oxblood-500">current</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="mt-3 text-[11px] font-body italic text-ink-300 text-center">
                Timer keeps running. Time on the previous task is saved.
              </div>
            </div>
          )}
          {isBreak && (
            <div className="mt-5 font-body italic text-[14px] text-ink-500">
              Stretch. Sip water. Look at something far away.
            </div>
          )}
          <div className="mt-6 flex gap-2 justify-center flex-wrap">
            {isBreak ? (
              <button onClick={skipBreak} className="px-5 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px]">Done with break</button>
            ) : (
              <>
                <button onClick={stopFocus} className="px-5 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook font-display italic text-[14px] flex items-center gap-2">
                  <Square className="w-3.5 h-3.5" /> Stop
                </button>
                {!showSwitchPicker && todayTasks.length > 0 && (
                  <button
                    onClick={() => setShowSwitchPicker(true)}
                    className="px-5 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook font-display italic text-[14px] flex items-center gap-2"
                    title="Switch to a different task without losing time logged so far"
                  >
                    <Shuffle className="w-3.5 h-3.5" /> Switch task
                  </button>
                )}
                {pinnedTask && (
                  <button onClick={() => { updateTask(pinnedTask.id, { status: 'done', completedAt: Date.now() }); stopFocus(); }} className="px-5 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center gap-2">
                    <Check className="w-3.5 h-3.5" /> Mark done
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <h2 className="font-display italic text-[20px] text-ink mb-3">Pick a task</h2>
            {todayTasks.length === 0 ? (
              <p className="font-body italic text-[13px] text-ink-300">Add something to today first.</p>
            ) : (
              <div className="space-y-1">
                {todayTasks.map((t) => (
                  <button
                    key={t.id} onClick={() => setSelectedTaskId(t.id)}
                    className={`w-full text-left px-3 py-2 border rounded-notebook transition ${selectedTaskId === t.id ? 'border-oxblood-500 bg-oxblood-50' : 'border-paper-400 hover:border-ink'}`}
                  >
                    <span className={`text-[14px] ${selectedTaskId === t.id ? 'text-ink font-medium' : 'text-ink-500'}`}>{t.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display italic text-[20px] text-ink mb-3">For how long?</h2>
            <div className="flex gap-2">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m} onClick={() => setDuration(m)}
                  className={`flex-1 py-2.5 rounded-notebook font-mono text-[15px] tabular-nums transition ${duration === m ? 'bg-oxblood-500 text-paper' : 'border border-paper-400 hover:border-ink text-ink'}`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => startFocus(selectedTaskId, duration)}
            disabled={todayTasks.length > 0 && !selectedTaskId}
            className="w-full py-3 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[16px] flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" /> Start {duration}-minute focus
          </button>
        </div>
      )}

      <div className="text-center font-display italic text-[12px] text-ink-300">
        {focus.sessionsToday} {focus.sessionsToday === 1 ? 'session' : 'sessions'} today
      </div>
      <div className="text-center font-display italic text-[11px] text-ink-300">
        — music lives in the bottom-right corner, plays across tabs —
      </div>
    </div>
  );
}
