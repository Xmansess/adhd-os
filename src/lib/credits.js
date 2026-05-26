import { todayKey, isSameDay, isCompletionDone } from './helpers';

// Single source of truth for credit weights. The badge's "How credits work"
// popover reads from this so the table never drifts from the math.
export const CREDIT_VALUES = { habit: 5, task: 10, expense: 1, income: 3, sideGig: 8, workout: 15 };

// Friendly labels + accent words used by the popover and Settings.
// One per *source*, not per CREDIT_VALUES entry — money has three sub-sources
// but the user thinks of "logging money" as one thing.
export const CREDIT_SOURCES = [
  { key: 'tasks',    label: 'Completing a task',         value: CREDIT_VALUES.task,    suffix: 'each' },
  { key: 'workouts', label: 'Completing a workout',      value: CREDIT_VALUES.workout, suffix: 'each' },
  { key: 'habits',   label: 'Marking a habit done',      value: CREDIT_VALUES.habit,   suffix: 'each' },
  { key: 'sideGig',  label: 'Logging side-gig income',   value: CREDIT_VALUES.sideGig, suffix: 'each' },
  { key: 'income',   label: 'Logging regular income',    value: CREDIT_VALUES.income,  suffix: 'each' },
  { key: 'expense',  label: 'Logging an expense',        value: CREDIT_VALUES.expense, suffix: 'each' },
];

export const computeCredits = (habits, tasks, transactions, workouts = []) => {
  let total = 0;
  let today = 0;
  const breakdown = { habits: 0, tasks: 0, money: 0, workouts: 0 };
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);
  const todayStr = todayKey();

  habits.forEach((h) => {
    Object.entries(h.completions || {}).forEach(([date, entry]) => {
      // Only count fully-done days; an in-progress routine doesn't earn the
      // habit credit until the last sub-step is ticked.
      if (!isCompletionDone(entry)) return;
      total += CREDIT_VALUES.habit;
      breakdown.habits += CREDIT_VALUES.habit;
      if (date === todayStr) today += CREDIT_VALUES.habit;
    });
  });

  tasks
    .filter((t) => t.status === 'done')
    .forEach((t) => {
      total += CREDIT_VALUES.task;
      breakdown.tasks += CREDIT_VALUES.task;
      if (t.completedAt && new Date(t.completedAt) >= today0) today += CREDIT_VALUES.task;
    });

  transactions.forEach((t) => {
    const v =
      t.type === 'expense'
        ? CREDIT_VALUES.expense
        : t.source === 'side'
        ? CREDIT_VALUES.sideGig
        : CREDIT_VALUES.income;
    total += v;
    breakdown.money += v;
    if (isSameDay(t.date, new Date())) today += v;
  });

  (workouts || []).forEach((w) => {
    if (w.status !== 'done') return;
    total += CREDIT_VALUES.workout;
    breakdown.workouts += CREDIT_VALUES.workout;
    if (w.completedAt && new Date(w.completedAt) >= today0) today += CREDIT_VALUES.workout;
  });

  return { total, today, breakdown };
};

// Per-source counts for today only. Used by the popover so the user can see
// where their +N's came from without having to do the multiplication.
export const breakdownToday = (habits, tasks, transactions, workouts = []) => {
  const todayStr = todayKey();
  const today0 = new Date(); today0.setHours(0, 0, 0, 0);

  let habitDoneCount = 0;
  habits.forEach((h) => {
    if (isCompletionDone(h.completions?.[todayStr])) habitDoneCount += 1;
  });

  let taskDoneCount = 0;
  tasks.forEach((t) => {
    if (t.status === 'done' && t.completedAt && new Date(t.completedAt) >= today0) {
      taskDoneCount += 1;
    }
  });

  let sideCount = 0, incomeCount = 0, expenseCount = 0;
  transactions.forEach((t) => {
    if (!isSameDay(t.date, new Date())) return;
    if (t.type === 'expense') expenseCount += 1;
    else if (t.source === 'side') sideCount += 1;
    else incomeCount += 1;
  });

  let workoutDoneCount = 0;
  (workouts || []).forEach((w) => {
    if (w.status === 'done' && w.completedAt && new Date(w.completedAt) >= today0) {
      workoutDoneCount += 1;
    }
  });

  return [
    { key: 'tasks',    label: 'tasks done',       count: taskDoneCount,    value: CREDIT_VALUES.task },
    { key: 'workouts', label: 'workouts done',    count: workoutDoneCount, value: CREDIT_VALUES.workout },
    { key: 'habits',   label: 'habits done',      count: habitDoneCount,   value: CREDIT_VALUES.habit },
    { key: 'sideGig',  label: 'side-gig logs',    count: sideCount,        value: CREDIT_VALUES.sideGig },
    { key: 'income',   label: 'income logs',      count: incomeCount,      value: CREDIT_VALUES.income },
    { key: 'expense',  label: 'expense logs',     count: expenseCount,     value: CREDIT_VALUES.expense },
  ].filter((row) => row.count > 0);
};
