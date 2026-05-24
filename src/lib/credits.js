import { todayKey, isSameDay } from './helpers';

export const CREDIT_VALUES = { habit: 5, task: 10, expense: 1, income: 3, sideGig: 8 };

export const computeCredits = (habits, tasks, transactions) => {
  let total = 0;
  let today = 0;
  const breakdown = { habits: 0, tasks: 0, money: 0 };
  const today0 = new Date();
  today0.setHours(0, 0, 0, 0);
  const todayStr = todayKey();

  habits.forEach((h) => {
    Object.keys(h.completions || {}).forEach((date) => {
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

  return { total, today, breakdown };
};
