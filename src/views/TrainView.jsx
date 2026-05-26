import { useMemo, useState } from 'react';
import {
  Dumbbell, Play, History, User, ChevronRight, Sparkles, Edit2, Calendar, Library as LibraryIcon,
} from 'lucide-react';
import {
  buildSessionForToday, PATTERNS, LEVEL_NAMES, defaultStateForLevel, getExerciseById,
  getAnimationForExercise,
} from '../lib/calisthenics';
import ExerciseAnimation from './../components/ExerciseAnimation';
import TrainProfileView from './TrainProfileView';
import TrainOnboarding from './TrainOnboarding';
import TrainSessionView from './TrainSessionView';
import TrainHistoryView, { formatRoutineDay } from './TrainHistoryView';
import TrainLibraryView from './TrainLibraryView';

function patternLabel(id) {
  const p = PATTERNS.find((x) => x.id === id);
  return p ? p.label : id;
}

function ProgressionDashboard({ state }) {
  const rows = PATTERNS.map((p) => {
    const cur = state[p.id];
    return { id: p.id, label: p.label, level: cur?.level || '—', since: cur?.sinceSessions || 0 };
  });
  return (
    <div>
      <div className="eyebrow mb-2">Where you are</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {rows.map((r) => (
          <div key={r.id} className="flex items-baseline gap-2 text-[13px]">
            <span className="text-ink-500 flex-1 truncate">{r.label}</span>
            <span className="font-mono text-[12px] tabular-nums text-oxblood-500">{r.level}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TodaysSessionCard({ draft, onStart }) {
  if (!draft) {
    return (
      <div className="pn-card p-5 text-center">
        <p className="font-body italic text-[14px] text-ink-500">No session built — check your profile is saved.</p>
      </div>
    );
  }
  return (
    <div className="pn-card p-5 space-y-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="eyebrow flex items-center gap-1.5">
            <Calendar className="w-3 h-3" /> today's session
          </div>
          <h2 className="font-display italic text-[22px] text-ink leading-tight mt-1">{draft.dayLabel}</h2>
        </div>
        <div className="font-mono text-[11px] text-ink-300 tabular-nums text-right">
          {draft.exercises.length} ex<br />~{draft.estimatedMinutes} min
        </div>
      </div>
      <ul className="space-y-2 pt-2 border-t border-paper-300/60">
        {draft.exercises.map((ex, i) => {
          const full = getExerciseById(ex.exerciseId);
          const anim = getAnimationForExercise(full || ex);
          return (
            <li key={i} className="grid grid-cols-[24px_64px_1fr_auto_auto] gap-2 items-center text-[13px]">
              <span className="font-mono text-[10px] text-ink-300 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <div className="pn-card p-0.5" style={{ background: 'rgba(255,255,255,0.5)' }}>
                <ExerciseAnimation animation={anim} title={ex.name} />
              </div>
              <span className="text-ink min-w-0 truncate">{ex.name}</span>
              <span className="font-mono text-[10px] text-ink-300 tabular-nums">
                {ex.target.sets}×{ex.target.seconds != null ? `${ex.target.seconds}s` : (ex.target.reps ?? 'max')}
              </span>
              <span className="font-mono text-[10px] text-oxblood-400">{ex.level}</span>
            </li>
          );
        })}
      </ul>
      <button
        onClick={onStart}
        className="w-full px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
      >
        <Play className="w-4 h-4" /> Start
      </button>
    </div>
  );
}

function RecentSessions({ workouts, onOpenHistory }) {
  const sessions = (workouts || [])
    .filter((w) => w.status === 'done')
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))
    .slice(0, 5);
  if (sessions.length === 0) {
    return (
      <div className="text-[12px] italic text-ink-300">No sessions yet.</div>
    );
  }
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <div className="eyebrow">Recent</div>
        <button onClick={onOpenHistory} className="font-display italic text-[11px] text-ink-300 hover:text-ink transition flex items-center gap-1">
          all history <ChevronRight className="w-3 h-3" />
        </button>
      </div>
      <div>
        {sessions.map((w) => {
          const totalSets = (w.exercises || []).reduce((s, ex) => s + (ex.sets?.length || 0), 0);
          return (
            <div key={w.id} className="flex items-baseline gap-3 py-1.5 border-b border-paper-300/60 last:border-b-0 text-[12px]">
              <Dumbbell className="w-3 h-3 text-ink-300" />
              <span className="text-ink flex-1">
                {formatRoutineDay(w.routineDay)}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-ink-300">
                {new Date(w.completedAt || w.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                {' · '}{totalSets} sets
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Train tab orchestrator. Local state controls which sub-view is active:
 *   'dashboard'  — landing, shows today's session + progression
 *   'session'    — full session player (modal-ish, takes over the view)
 *   'history'    — full session log
 *   'profile'    — profile editor
 *   'onboarding' — first-visit splash
 */
export default function TrainView({
  profile, state, workouts,
  updateTrainerProfile, replaceTrainerState,
  addWorkout, updateWorkout, completeWorkout, deleteWorkout,
}) {
  const [mode, setMode] = useState(() => {
    if (!profile) return 'onboarding';
    return 'dashboard';
  });
  const [activeWorkoutId, setActiveWorkoutId] = useState(null);

  const draft = useMemo(() => {
    if (!profile) return null;
    return buildSessionForToday(profile, state, workouts);
  }, [profile, state, workouts]);

  // === Onboarding outcomes ===
  const startOnboardingFlow = () => {
    setMode('profile');
  };
  const skipOnboardingFlow = () => {
    setMode('profile');
  };
  const handleProfileSave = (nextProfile, nextState) => {
    updateTrainerProfile({ ...nextProfile });
    replaceTrainerState(nextState);
    setMode('dashboard');
  };
  const handleProfileSkipOnboarding = (nextProfile, nextState) => {
    updateTrainerProfile({ ...nextProfile, onboardingState: 'done' });
    replaceTrainerState(nextState);
    setMode('dashboard');
  };

  // === Session flow ===
  const startSession = () => {
    if (!draft) return;
    const id = addWorkout({
      routineKey: draft.routineKey,
      routineDay: draft.routineDay,
      dayLabel: draft.dayLabel,
      isOnboarding: !!draft.isOnboarding,
      exercises: [],     // populated on completion
    });
    setActiveWorkoutId(id);
    setMode('session');
  };
  const handleSessionComplete = (payload) => {
    if (activeWorkoutId) {
      completeWorkout(activeWorkoutId, payload);
      // If we're in onboarding, count this session and advance state.
      if (profile && profile.onboardingState && profile.onboardingState !== 'done') {
        const newCount = (workouts || []).filter((w) => w.isOnboarding && w.status === 'done').length + 1;
        let nextOnb = profile.onboardingState;
        if (newCount >= 6) nextOnb = 'done';
        else if (newCount >= 3) nextOnb = 'week2';
        else nextOnb = 'week1';
        updateTrainerProfile({ onboardingState: nextOnb });
      }
    }
    setActiveWorkoutId(null);
    setMode('dashboard');
  };
  const handleSessionCancel = () => {
    // Drop the in-progress workout if it has no logged exercises.
    if (activeWorkoutId) {
      const w = workouts.find((x) => x.id === activeWorkoutId);
      if (w && (!w.exercises || w.exercises.length === 0) && w.status === 'in_progress') {
        deleteWorkout(activeWorkoutId);
      }
    }
    setActiveWorkoutId(null);
    setMode('dashboard');
  };

  // === Renders ===
  if (mode === 'onboarding') {
    return (
      <TrainOnboarding
        profile={profile}
        onStart={startOnboardingFlow}
        onSkip={skipOnboardingFlow}
      />
    );
  }
  if (mode === 'profile') {
    return (
      <TrainProfileView
        profile={profile}
        state={state}
        onSave={handleProfileSave}
        onSkipOnboarding={handleProfileSkipOnboarding}
        onCancel={profile ? () => setMode('dashboard') : null}
      />
    );
  }
  if (mode === 'session') {
    return (
      <TrainSessionView
        draft={draft}
        profile={profile}
        onComplete={handleSessionComplete}
        onCancel={handleSessionCancel}
      />
    );
  }
  if (mode === 'history') {
    return (
      <div className="space-y-4">
        <header className="flex items-baseline justify-between">
          <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
            <History className="w-5 h-5 text-oxblood-500" /> Training history
          </h1>
          <button onClick={() => setMode('dashboard')} className="font-display italic text-[12px] text-ink-300 hover:text-ink">
            back
          </button>
        </header>
        <TrainHistoryView workouts={workouts} onDelete={deleteWorkout} />
      </div>
    );
  }
  if (mode === 'library') {
    return <TrainLibraryView onBack={() => setMode('dashboard')} />;
  }

  // === Dashboard ===
  const onboardingActive = profile && profile.onboardingState && profile.onboardingState !== 'done';

  return (
    <div className="space-y-6">
      <header className="flex items-baseline justify-between">
        <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
          <Dumbbell className="w-5 h-5 text-oxblood-500" /> Train
        </h1>
        <div className="flex gap-3 text-[12px]">
          <button onClick={() => setMode('library')} className="font-display italic text-ink-300 hover:text-ink flex items-center gap-1">
            <LibraryIcon className="w-3 h-3" /> library
          </button>
          <button onClick={() => setMode('history')} className="font-display italic text-ink-300 hover:text-ink flex items-center gap-1">
            <History className="w-3 h-3" /> history
          </button>
          <button onClick={() => setMode('profile')} className="font-display italic text-ink-300 hover:text-ink flex items-center gap-1">
            <User className="w-3 h-3" /> profile
          </button>
        </div>
      </header>

      {onboardingActive && (
        <div className="pn-card p-3 flex items-start gap-2" style={{ borderColor: 'var(--pn-accent-soft)' }}>
          <Sparkles className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
          <div className="text-[12px] text-ink-500 flex-1">
            <span className="font-display italic text-ink">Onboarding · {profile.onboardingState === 'week2' ? 'week 2' : 'week 1'}.</span>
            {' '}A few short test sessions will set your starting levels.
          </div>
        </div>
      )}

      <TodaysSessionCard draft={draft} onStart={startSession} />

      <ProgressionDashboard state={state || {}} />

      <RecentSessions workouts={workouts} onOpenHistory={() => setMode('history')} />
    </div>
  );
}
