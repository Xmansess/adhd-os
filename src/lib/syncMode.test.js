import { describe, it, expect, beforeEach } from 'vitest';
import {
  getSyncMode,
  setSyncMode,
  hasChosenMode,
  markModeChosen,
  resetModeChoice,
  requestRepick,
  isRepickRequested,
  clearRepick,
  isExistingUser,
} from './syncMode';

// In-memory localStorage stand-in. syncMode.js reads `window.localStorage` at
// call time, so swapping globalThis.window per test is enough.
function makeLocalStorage(initial = {}) {
  let store = { ...initial };
  return {
    get length() { return Object.keys(store).length; },
    key(i) { return Object.keys(store)[i] ?? null; },
    getItem(k) { return k in store ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; },
    clear() { store = {}; },
  };
}

// A localStorage whose every access throws, to exercise the fail-safe paths.
const throwingLocalStorage = new Proxy({}, {
  get() { throw new Error('localStorage unavailable'); },
});

beforeEach(() => {
  globalThis.window = { localStorage: makeLocalStorage() };
});

describe('hasChosenMode / markModeChosen', () => {
  it('is false on a fresh device', () => {
    expect(hasChosenMode()).toBe(false);
  });

  it('round-trips after markModeChosen', () => {
    markModeChosen();
    expect(hasChosenMode()).toBe(true);
  });

  it('returns true when localStorage throws (never trap the user)', () => {
    globalThis.window = { localStorage: throwingLocalStorage };
    expect(hasChosenMode()).toBe(true);
  });
});

describe('resetModeChoice', () => {
  it('clears both the chosen flag and the mode', () => {
    setSyncMode('cloud');
    markModeChosen();
    expect(hasChosenMode()).toBe(true);

    resetModeChoice();
    expect(hasChosenMode()).toBe(false);
    // Mode key removed → getSyncMode falls back to the build default.
    expect(['local-only', 'cloud']).toContain(getSyncMode());
  });
});

describe('requestRepick / isRepickRequested / clearRepick', () => {
  it('clears the current choice and flags a re-pick', () => {
    setSyncMode('cloud');
    markModeChosen();
    requestRepick();
    expect(hasChosenMode()).toBe(false);
    expect(isRepickRequested()).toBe(true);
  });

  it('re-pick flag does NOT count as existing usage', () => {
    requestRepick();
    expect(isExistingUser()).toBe(false);
  });

  it('clearRepick removes the flag', () => {
    requestRepick();
    clearRepick();
    expect(isRepickRequested()).toBe(false);
  });

  it('a re-pick survives even when real data is present (the bug fix)', () => {
    globalThis.window = { localStorage: makeLocalStorage({ 'adhd-os:tasks': '[]' }) };
    requestRepick();
    // existing data is present, but a re-pick was explicitly requested
    expect(isExistingUser()).toBe(true);
    expect(isRepickRequested()).toBe(true);
  });
});

describe('isExistingUser', () => {
  it('is false for a truly fresh device', () => {
    expect(isExistingUser()).toBe(false);
  });

  it('is true when a sync mode was previously set', () => {
    setSyncMode('github');
    expect(isExistingUser()).toBe(true);
  });

  it('is true when a GitHub token is present', () => {
    globalThis.window = { localStorage: makeLocalStorage({ 'adhd-os:sync:pat': 'ghp_x' }) };
    expect(isExistingUser()).toBe(true);
  });

  it('is true when any app data key is present', () => {
    globalThis.window = { localStorage: makeLocalStorage({ 'adhd-os:tasks': '[]' }) };
    expect(isExistingUser()).toBe(true);
  });

  it('does NOT count the chosen flag alone as existing usage', () => {
    globalThis.window = { localStorage: makeLocalStorage({ 'adhd-os:sync-mode:chosen': 'true' }) };
    expect(isExistingUser()).toBe(false);
  });

  it('ignores unrelated (non adhd-os) keys', () => {
    globalThis.window = { localStorage: makeLocalStorage({ 'theme': 'dark' }) };
    expect(isExistingUser()).toBe(false);
  });

  it('fails safe (true) when localStorage throws', () => {
    globalThis.window = { localStorage: throwingLocalStorage };
    expect(isExistingUser()).toBe(true);
  });
});
