import { useState } from 'react';
import { Coffee, Square, Check, Play } from 'lucide-react';
import MusicPlayer from '../components/MusicPlayer';

export default function FocusView({ focus, now, todayTasks, tasks, startFocus, stopFocus, skipBreak, updateTask }) {
  const [duration, setDuration] = useState(25);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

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
    <div className="space-y-6">
      {(isRunning || isBreak) ? (
        <div className={`bg-white rounded-3xl border-2 ${isBreak ? 'border-emerald-200' : 'border-orange-200'} p-8 text-center shadow-sm`}>
          <div className={`text-xs uppercase tracking-widest font-semibold ${isBreak ? 'text-emerald-600' : 'text-orange-600'} mb-2`}>
            {isBreak ? <span className="inline-flex items-center gap-1"><Coffee className="w-3 h-3" /> Break</span> : 'In focus'}
          </div>
          <div className="text-7xl font-light tabular-nums text-stone-800 mt-2">
            {remainingMin}:{String(remainingSecPart).padStart(2, '0')}
          </div>
          <div className="h-2 bg-stone-100 rounded-full mt-6 overflow-hidden">
            <div className={`h-full ${isBreak ? 'bg-emerald-500' : 'bg-orange-500'} transition-all duration-1000`} style={{ width: `${progress * 100}%` }} />
          </div>
          {pinnedTask && !isBreak && (
            <div className="mt-6 p-4 bg-orange-50 rounded-2xl">
              <div className="text-xs uppercase tracking-wider text-orange-600 font-semibold mb-1">Working on</div>
              <div className="text-stone-800 font-medium">{pinnedTask.text}</div>
            </div>
          )}
          {isBreak && <div className="mt-6 text-stone-500 text-sm">Stretch. Sip water. Look at something far away.</div>}
          <div className="mt-6 flex gap-2 justify-center">
            {isBreak ? (
              <button onClick={skipBreak} className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium transition flex items-center gap-2">Done with break</button>
            ) : (
              <button onClick={stopFocus} className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-medium transition flex items-center gap-2"><Square className="w-4 h-4" /> Stop</button>
            )}
            {pinnedTask && !isBreak && (
              <button onClick={() => { updateTask(pinnedTask.id, { status: 'done', completedAt: Date.now() }); stopFocus(); }} className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium transition flex items-center gap-2">
                <Check className="w-4 h-4" /> Mark done
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-4">Pick a task</h2>
          {todayTasks.length === 0 ? (
            <div className="text-center py-6"><p className="text-stone-500 text-sm">Add something to today first.</p></div>
          ) : (
            <div className="space-y-2">
              {todayTasks.map((t) => (
                <button key={t.id} onClick={() => setSelectedTaskId(t.id)} className={`w-full text-left p-3 rounded-xl border-2 transition ${selectedTaskId === t.id ? 'border-orange-400 bg-orange-50' : 'border-stone-200 bg-white hover:border-stone-300'}`}>
                  <span className={selectedTaskId === t.id ? 'text-stone-900 font-medium' : 'text-stone-700'}>{t.text}</span>
                </button>
              ))}
            </div>
          )}
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 mb-3">Duration</h3>
            <div className="flex gap-2">
              {[15, 25, 45, 60].map((m) => (
                <button key={m} onClick={() => setDuration(m)} className={`flex-1 py-2.5 rounded-xl font-medium transition ${duration === m ? 'bg-orange-500 text-white' : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}`}>{m}m</button>
              ))}
            </div>
          </div>
          <button onClick={() => startFocus(selectedTaskId, duration)} disabled={todayTasks.length > 0 && !selectedTaskId} className="w-full mt-6 py-4 bg-orange-500 hover:bg-orange-600 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-2xl font-semibold transition flex items-center justify-center gap-2 text-lg">
            <Play className="w-5 h-5" /> Start {duration}-minute focus
          </button>
        </div>
      )}

      <MusicPlayer />

      <div className="text-center text-xs text-stone-400">
        {focus.sessionsToday} {focus.sessionsToday === 1 ? 'session' : 'sessions'} today
      </div>
    </div>
  );
}
