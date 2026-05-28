import { describe, it, expect } from 'vitest';
import { dateKey, forgivingSignal, daysBetweenDateKeys } from './helpers';

// Build a completions object marking the most recent `n` days (offset back from today) done.
function recentCompletions(n) {
  const out = {};
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out[dateKey(d)] = true;
  }
  return out;
}

describe('forgivingSignal', () => {
  it('counts a full window', () => {
    expect(forgivingSignal(recentCompletions(14), 14)).toEqual({ done: 14, window: 14 });
  });

  it('counts a partial window (the common case) without zeroing on a miss', () => {
    // Mark the last 12 days done, leave 2 of the 14-day window blank.
    expect(forgivingSignal(recentCompletions(12), 14)).toEqual({ done: 12, window: 14 });
  });

  it('handles empty / missing completions', () => {
    expect(forgivingSignal({}, 14)).toEqual({ done: 0, window: 14 });
    expect(forgivingSignal(undefined, 14)).toEqual({ done: 0, window: 14 });
  });

  it('defaults the window to 14', () => {
    expect(forgivingSignal({}).window).toBe(14);
  });
});

describe('daysBetweenDateKeys', () => {
  it('computes a multi-day gap', () => {
    expect(daysBetweenDateKeys('2026-05-20', '2026-05-27')).toBe(7);
  });

  it('is zero for the same day', () => {
    expect(daysBetweenDateKeys('2026-05-27', '2026-05-27')).toBe(0);
  });

  it('crosses a month boundary correctly', () => {
    // Feb 2026 has 28 days: Feb 28 -> Mar 1 is 1 day.
    expect(daysBetweenDateKeys('2026-02-28', '2026-03-01')).toBe(1);
  });

  it('returns 0 when an input is missing (first-ever open)', () => {
    expect(daysBetweenDateKeys(null, '2026-05-27')).toBe(0);
    expect(daysBetweenDateKeys('2026-05-27', null)).toBe(0);
  });
});
