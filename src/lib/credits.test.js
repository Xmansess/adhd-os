import { describe, it, expect } from 'vitest';
import { computeCredits, CREDIT_VALUES } from './credits';

// Clear-the-slate selection mirrors App.clearSlate: undone today-tasks are those
// with status 'today' (done tasks have status 'done'). Kept here as the spec the
// regression test pins.
const selectUndoneToday = (tasks) => tasks.filter((t) => t.status === 'today');

describe('clear-the-slate is credit-safe (CRITICAL regression)', () => {
  const doneTask = { id: 'd1', status: 'done', completedAt: Date.now() };
  const undone1 = { id: 't1', status: 'today' };
  const undone2 = { id: 't2', status: 'today' };
  const tasks = [doneTask, undone1, undone2];

  it('selects only undone today-tasks', () => {
    expect(selectUndoneToday(tasks).map((t) => t.id)).toEqual(['t1', 't2']);
  });

  it('keeps the credit total unchanged after clearing undone today-tasks', () => {
    const before = computeCredits([], tasks, [], []).total;
    const cleared = new Set(selectUndoneToday(tasks).map((t) => t.id));
    const after = computeCredits([], tasks.filter((t) => !cleared.has(t.id)), [], []).total;
    expect(after).toBe(before);
    // And the value is exactly the one done task's worth — undone tasks never counted.
    expect(after).toBe(CREDIT_VALUES.task);
  });
});
