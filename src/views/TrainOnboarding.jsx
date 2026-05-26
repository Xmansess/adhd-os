import { Sparkles, ArrowRight, FastForward } from 'lucide-react';

/**
 * First-visit splash for the Train tab when the user hasn't set up a profile
 * or is still in the 14-day onboarding window.
 *
 * Two outcomes:
 *   - Continue → opens the profile editor (and onboarding state stays 'pending'
 *     until the user finishes their first test session)
 *   - Skip → opens the profile editor in "I know my levels" mode
 */
export default function TrainOnboarding({ profile, onStart, onSkip }) {
  const inProgress = profile && profile.onboardingState && profile.onboardingState !== 'done';
  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">Calisthenics</div>
        <h1 className="font-display italic text-[36px] text-ink leading-tight">Train</h1>
      </header>

      <div className="pn-card p-5 space-y-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-oxblood-500" />
          <h2 className="font-display italic text-[20px] text-ink">
            {inProgress ? 'Continue onboarding' : 'Two-week onboarding'}
          </h2>
        </div>
        <p className="font-body text-[14px] leading-relaxed text-ink">
          For the first 14 days, the trainer figures out where you actually are. Six short test sessions
          across two weeks tell us your starting level on each pattern: push, pull, squat, core.
          After that, you get the right routine — not a beginner program when you can already do pull-ups,
          and not an advanced one before you can.
        </p>
        <ul className="text-[12px] text-ink-500 italic space-y-1 mt-1">
          <li>· Week 1 — 3 sessions, max reps at L1 of each pattern to anchor your level</li>
          <li>· Week 2 — 3 ramp sessions at the right level with one extra set each</li>
          <li>· Day 15 — your routine kicks in</li>
        </ul>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onStart}
          className="flex-1 px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
        >
          {inProgress ? 'Continue' : 'Set up profile'} <ArrowRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onSkip}
          className="px-3 py-2.5 border border-paper-400 hover:border-ink text-ink rounded-notebook text-[13px] font-display italic transition flex items-center gap-1.5"
        >
          <FastForward className="w-3 h-3" /> I already know my levels
        </button>
      </div>
    </div>
  );
}
