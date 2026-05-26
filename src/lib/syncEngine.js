// High-level sync orchestration.
//
// Job: keep the in-memory app state and the GitHub repo in agreement,
// transparently and resilient to flaky networks.
//
// Public API:
//   isEnabled()                  — sync configured and turned on
//   setEnabled(bool)             — enable/disable without losing config
//   subscribe(listener)          — observe status changes
//   getStatus()                  — { state, dirtyKeys, lastSyncedAt, error }
//   pullAll()                    — force a full pull now
//   pushAll()                    — force-push every local cached key to the repo
//                                  (used by "Push my local data" on first setup)
//   noteDirty(key, value)        — caller (storage.js) reports a local write
//   syncNow()                    — force any pending dirty pushes immediately
//   shutdown()                   — clear timers, used in tests
//
// Internal timing:
//   - 3s debounce on push per key (so a flurry of keystrokes doesn't spam)
//   - 5min periodic pull when tab visible
//   - immediate pull on `visibilitychange → visible` and `focus`
//
// State machine (state field):
//   'idle'       — fully synced, no pending work
//   'pulling'    — pulling files from remote
//   'pushing'    — pushing dirty keys
//   'offline'    — network unavailable
//   'rate-limit' — GitHub returned 429 or we've blown the budget
//   'error'      — last sync attempt failed; we'll retry on next trigger
//   'disabled'   — user turned sync off in Settings

import { getFile, putFile, pullAll as gitPullAll, isConfigured, keyToPath, getRateLimit } from './githubSync';
import { KEYS } from './storage';

// --- Module state -------------------------------------------------------

const PUSH_DEBOUNCE_MS = 3000;
const PERIODIC_PULL_MS = 5 * 60 * 1000;
const ENABLED_KEY = 'adhd-os:sync:enabled';

let _status = {
  state: 'idle',           // see state machine above
  dirtyKeys: new Set(),
  lastSyncedAt: null,
  lastError: null,
};
const _listeners = new Set();

// Per-key in-flight push promise + debounce timer
const _pushTimers = new Map();   // key -> setTimeout id
const _shaCache   = new Map();   // key -> latest sha (per-tab, refreshed on read)
const _latestValue = new Map();  // key -> latest in-memory value (for debounced push)
let _periodicTimer = null;

// --- Status pub/sub ----------------------------------------------------

function emit() {
  // Clone to avoid listeners mutating during iteration.
  const snapshot = {
    state: _status.state,
    dirtyKeys: new Set(_status.dirtyKeys),
    lastSyncedAt: _status.lastSyncedAt,
    lastError: _status.lastError,
    rateLimit: getRateLimit(),
  };
  for (const fn of _listeners) {
    try { fn(snapshot); } catch (e) { console.error('[syncEngine] listener threw', e); }
  }
}

export function subscribe(listener) {
  _listeners.add(listener);
  // Send initial state
  try { listener(getStatus()); } catch {}
  return () => _listeners.delete(listener);
}

export function getStatus() {
  return {
    state: _status.state,
    dirtyKeys: new Set(_status.dirtyKeys),
    lastSyncedAt: _status.lastSyncedAt,
    lastError: _status.lastError,
    rateLimit: getRateLimit(),
  };
}

function setState(state, extra = {}) {
  _status.state = state;
  if (extra.lastSyncedAt != null) _status.lastSyncedAt = extra.lastSyncedAt;
  if ('lastError' in extra) _status.lastError = extra.lastError;
  emit();
}

// --- Enable/disable ----------------------------------------------------

export function isEnabled() {
  try {
    if (!isConfigured()) return false;
    return window.localStorage.getItem(ENABLED_KEY) !== 'false';
  } catch { return false; }
}

export function setEnabled(on) {
  try { window.localStorage.setItem(ENABLED_KEY, on ? 'true' : 'false'); } catch {}
  if (on) {
    startPeriodicPull();
    setState('idle');
  } else {
    stopPeriodicPull();
    setState('disabled');
  }
  emit();
}

// --- Pulls --------------------------------------------------------------

let _pullInFlight = null;

export async function pullAll({ onKeyLoaded } = {}) {
  if (!isEnabled()) return null;
  if (_pullInFlight) return _pullInFlight;
  _pullInFlight = (async () => {
    setState('pulling');
    try {
      const map = await gitPullAll();
      for (const [key, { content, sha }] of map.entries()) {
        if (sha) _shaCache.set(key, sha);
        if (onKeyLoaded) onKeyLoaded(key, content);
      }
      _status.lastSyncedAt = Date.now();
      _status.lastError = null;
      if (!navigator.onLine) setState('offline');
      else setState('idle', { lastSyncedAt: Date.now(), lastError: null });
      return map;
    } catch (e) {
      _status.lastError = e.message || String(e);
      setState(navigator.onLine ? 'error' : 'offline', { lastError: e.message || String(e) });
      throw e;
    } finally {
      _pullInFlight = null;
    }
  })();
  return _pullInFlight;
}

// --- Pushes ------------------------------------------------------------

/**
 * Caller (storage.js safeSet) tells us a key changed. We debounce + push.
 */
export function noteDirty(key, value) {
  if (!isEnabled()) return;
  _latestValue.set(key, value);
  _status.dirtyKeys.add(key);
  emit();

  // Reset/start debounce timer
  if (_pushTimers.has(key)) clearTimeout(_pushTimers.get(key));
  const t = setTimeout(() => {
    _pushTimers.delete(key);
    flushKey(key).catch((e) => console.error('[syncEngine] flush', key, e));
  }, PUSH_DEBOUNCE_MS);
  _pushTimers.set(key, t);
}

async function flushKey(key) {
  if (!isEnabled()) return;
  const value = _latestValue.get(key);
  if (value === undefined) return;
  const path = keyToPath(key);
  const sha = _shaCache.get(key) || null;

  setState('pushing');
  try {
    let result = await putFile(path, value, sha, `update ${path} from ${navigator.userAgent.includes('Mobile') ? 'mobile' : 'desktop'}`);
    if (result.conflict) {
      // Pull the remote file to get a fresh sha, then retry once.
      const fresh = await getFile(path);
      _shaCache.set(key, fresh.sha);
      // Last-write-wins: force overwrite with our current value.
      result = await putFile(path, value, fresh.sha, `force update ${path} (conflict resolved local)`);
    }
    if (!result.ok) {
      _status.lastError = `push ${key}: ${result.status} ${result.error || ''}`.trim();
      setState('error', { lastError: _status.lastError });
      // Don't clear dirty so a future trigger retries.
      return;
    }
    _shaCache.set(key, result.sha);
    _status.dirtyKeys.delete(key);
    _status.lastSyncedAt = Date.now();
    _status.lastError = null;
    setState(_status.dirtyKeys.size > 0 ? 'pushing' : 'idle', {
      lastSyncedAt: Date.now(),
      lastError: null,
    });
  } catch (e) {
    _status.lastError = e.message || String(e);
    setState(navigator.onLine ? 'error' : 'offline', { lastError: _status.lastError });
  }
}

/**
 * Force-flush all dirty keys NOW (no debounce). Used by Settings → "Sync now".
 */
export async function syncNow() {
  // Cancel any pending debounce timers; flush each key.
  for (const t of _pushTimers.values()) clearTimeout(t);
  _pushTimers.clear();
  const keys = [..._status.dirtyKeys];
  for (const k of keys) await flushKey(k);
}

/**
 * Push every storage key currently in localStorage to the repo. Used by
 * Sync Setup → "Push my local data to the cloud" on first run.
 *
 * @param values Map<key, value> — what the App currently has in memory
 */
export async function pushAll(values) {
  if (!isConfigured()) throw new Error('Sync not configured.');
  setState('pushing');
  try {
    for (const [key, value] of values.entries()) {
      _latestValue.set(key, value);
      await flushKey(key);
    }
    setState('idle', { lastSyncedAt: Date.now(), lastError: null });
  } catch (e) {
    setState('error', { lastError: e.message || String(e) });
    throw e;
  }
}

// --- Periodic pull -----------------------------------------------------

function startPeriodicPull() {
  stopPeriodicPull();
  _periodicTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    pullAll().catch(() => {});
  }, PERIODIC_PULL_MS);
}

function stopPeriodicPull() {
  if (_periodicTimer) clearInterval(_periodicTimer);
  _periodicTimer = null;
}

// --- Lifecycle ---------------------------------------------------------

/**
 * Call once on app boot.
 *
 * @param onKeyLoaded(key, value)  called for each key after initial pull.
 *                                  storage.js wires this to update React state.
 */
export async function init({ onKeyLoaded } = {}) {
  if (!isEnabled()) {
    setState('disabled');
    return;
  }
  // Pull on visibility / focus
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pullAll({ onKeyLoaded }).catch(() => {});
  });
  window.addEventListener('focus', () => {
    pullAll({ onKeyLoaded }).catch(() => {});
  });
  window.addEventListener('online', () => {
    setState('idle');
    pullAll({ onKeyLoaded }).catch(() => {});
    syncNow().catch(() => {});
  });
  window.addEventListener('offline', () => setState('offline'));

  startPeriodicPull();

  // Initial pull. Don't crash app boot if it fails — we have localStorage.
  try {
    await pullAll({ onKeyLoaded });
  } catch (e) {
    console.warn('[syncEngine] initial pull failed:', e.message);
  }
}

export function shutdown() {
  stopPeriodicPull();
  for (const t of _pushTimers.values()) clearTimeout(t);
  _pushTimers.clear();
  _latestValue.clear();
  _shaCache.clear();
  _status.dirtyKeys.clear();
  setState('disabled');
}
