// Cloud sync engine — same shape as lib/syncEngine.js (GitHub) but talks to
// the ADHD OS backend's /api/data/* endpoints.
//
// Public API mirrors syncEngine.js so storage.js can swap one for the other:
//   isEnabled()             — cloud mode active AND user is signed in
//   subscribe(listener)     — status pub/sub
//   getStatus()             — { state, dirtyKeys, lastSyncedAt, lastError, user }
//   noteDirty(key, value)   — debounced push
//   syncNow()               — force-flush dirty
//   pullAll({onKeyLoaded})  — full pull
//   pushAll(values)         — first-time upload of every local key
//   init({onKeyLoaded})     — boot wiring (visibility, online, periodic pull)
//   signIn()/signOut()/whoAmI() — auth helpers (proxy /auth/* and /api/me)
//   shutdown()              — clear timers
//
// Cookies (BetterAuth session) ride along automatically because fetch uses
// `credentials: 'include'` and the backend CORS allows credentials.

import { getCloudApiUrl, getSyncMode } from './syncMode';

const PUSH_DEBOUNCE_MS = 3000;
const PERIODIC_PULL_MS = 5 * 60 * 1000;

const _state = {
  state: 'idle',           // idle | pulling | pushing | offline | error | disabled | unauthenticated
  dirtyKeys: new Set(),
  lastSyncedAt: null,
  lastError: null,
  user: null,              // { id, email } or null
};
const _listeners = new Set();
const _pushTimers = new Map();
const _latestValue = new Map();
let _periodicTimer = null;

function emit() {
  const snap = {
    state: _state.state,
    dirtyKeys: new Set(_state.dirtyKeys),
    lastSyncedAt: _state.lastSyncedAt,
    lastError: _state.lastError,
    user: _state.user,
  };
  for (const fn of _listeners) {
    try { fn(snap); } catch (e) { console.error('[cloudSync] listener threw', e); }
  }
}

function setState(state, extra = {}) {
  _state.state = state;
  if ('lastSyncedAt' in extra) _state.lastSyncedAt = extra.lastSyncedAt;
  if ('lastError' in extra) _state.lastError = extra.lastError;
  if ('user' in extra) _state.user = extra.user;
  emit();
}

export function subscribe(listener) {
  _listeners.add(listener);
  try { listener(getStatus()); } catch {}
  return () => _listeners.delete(listener);
}

export function getStatus() {
  return {
    state: _state.state,
    dirtyKeys: new Set(_state.dirtyKeys),
    lastSyncedAt: _state.lastSyncedAt,
    lastError: _state.lastError,
    user: _state.user,
  };
}

function apiUrl(path) {
  const base = getCloudApiUrl().replace(/\/$/, '');
  return `${base}${path}`;
}

async function api(path, opts = {}) {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
    ...opts,
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    try { err.body = await res.json(); } catch {}
    throw err;
  }
  // Some endpoints return no body (204).
  if (res.status === 204) return null;
  return res.json();
}

/** Cloud mode is enabled when (a) the mode is 'cloud', (b) a base URL is set,
 *  and (c) we have a signed-in user (or we haven't checked yet — let pull verify). */
export function isEnabled() {
  return getSyncMode() === 'cloud' && !!getCloudApiUrl();
}

// ---- Auth helpers ---------------------------------------------------------

export async function signUp({ email, password, name }) {
  const r = await api('/auth/sign-up/email', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  _state.user = r?.user || null;
  emit();
  return r;
}

export async function signIn({ email, password }) {
  const r = await api('/auth/sign-in/email', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  _state.user = r?.user || null;
  emit();
  return r;
}

export async function signOut() {
  try { await api('/auth/sign-out', { method: 'POST' }); } catch {}
  _state.user = null;
  setState('disabled', { user: null });
}

export async function forgetPassword({ email }) {
  return api('/auth/forget-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/** Which social login providers the backend has configured, e.g. { google: true }.
 *  The sign-in screen uses this to avoid showing a button that can't work.
 *  Returns {} on any failure so the UI simply hides social buttons. */
export async function getSocialProviders() {
  try { return await api('/auth/social-providers'); } catch { return {}; }
}

/** Start the OAuth flow for a social provider. The backend returns the
 *  provider's consent URL; we redirect the browser there. After consent,
 *  the provider sends the user back to BACKEND_URL/auth/callback/<provider>,
 *  the backend sets the session cookie, then redirects to `callbackURL`. */
export async function signInWithSocial(provider) {
  const callbackURL = window.location.origin + window.location.pathname;
  const r = await api('/auth/sign-in/social', {
    method: 'POST',
    body: JSON.stringify({ provider, callbackURL }),
  });
  if (!r?.url) throw new Error('Provider did not return a redirect URL');
  window.location.href = r.url;
}

export async function whoAmI() {
  try {
    const u = await api('/api/me');
    _state.user = u;
    emit();
    return u;
  } catch (e) {
    if (e.status === 401) {
      _state.user = null;
      setState('unauthenticated', { user: null });
    }
    throw e;
  }
}

/** Full account export. Returns the dump JSON. */
export async function exportAll() {
  return api('/api/me/export', { method: 'POST' });
}

/** Wipe the account + all data on the server. Local state is the caller's concern. */
export async function deleteAccount() {
  return api('/api/me/delete', { method: 'POST' });
}

// ---- Data sync ------------------------------------------------------------

/** Pull every key from the server and call onKeyLoaded for each. */
export async function pullAll({ onKeyLoaded } = {}) {
  if (!isEnabled()) return null;
  setState('pulling');
  try {
    const manifest = await api('/api/data');
    const keys = Object.keys(manifest.manifest || {});
    for (const key of keys) {
      const r = await api(`/api/data/${encodeURIComponent(key)}`);
      if (onKeyLoaded) onKeyLoaded(key, r.value);
    }
    setState('idle', { lastSyncedAt: Date.now(), lastError: null });
    return manifest.manifest;
  } catch (e) {
    if (e.status === 401) {
      setState('unauthenticated', { lastError: 'sign-in required', user: null });
    } else {
      setState(navigator.onLine ? 'error' : 'offline', { lastError: e.message });
    }
    throw e;
  }
}

/** First-time upload: push every local cached value up. */
export async function pushAll(values) {
  if (!isEnabled()) throw new Error('cloud mode not enabled');
  setState('pushing');
  try {
    for (const [key, value] of values.entries()) {
      _latestValue.set(key, value);
      await flushKey(key);
    }
    setState('idle', { lastSyncedAt: Date.now(), lastError: null });
  } catch (e) {
    setState('error', { lastError: e.message });
    throw e;
  }
}

export function noteDirty(key, value) {
  if (!isEnabled()) return;
  _latestValue.set(key, value);
  _state.dirtyKeys.add(key);
  emit();
  if (_pushTimers.has(key)) clearTimeout(_pushTimers.get(key));
  const t = setTimeout(() => {
    _pushTimers.delete(key);
    flushKey(key).catch((e) => console.error('[cloudSync] flush', key, e));
  }, PUSH_DEBOUNCE_MS);
  _pushTimers.set(key, t);
}

async function flushKey(key) {
  if (!isEnabled()) return;
  const value = _latestValue.get(key);
  if (value === undefined) return;
  setState('pushing');
  try {
    await api(`/api/data/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    });
    _state.dirtyKeys.delete(key);
    setState(_state.dirtyKeys.size > 0 ? 'pushing' : 'idle', {
      lastSyncedAt: Date.now(),
      lastError: null,
    });
  } catch (e) {
    if (e.status === 401) {
      setState('unauthenticated', { lastError: 'sign-in required', user: null });
    } else {
      setState(navigator.onLine ? 'error' : 'offline', { lastError: e.message });
    }
  }
}

export async function syncNow() {
  for (const t of _pushTimers.values()) clearTimeout(t);
  _pushTimers.clear();
  const keys = [..._state.dirtyKeys];
  for (const k of keys) await flushKey(k);
}

function startPeriodicPull(opts = {}) {
  stopPeriodicPull();
  _periodicTimer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    pullAll(opts).catch(() => {});
  }, PERIODIC_PULL_MS);
}

function stopPeriodicPull() {
  if (_periodicTimer) clearInterval(_periodicTimer);
  _periodicTimer = null;
}

export async function init({ onKeyLoaded } = {}) {
  if (!isEnabled()) {
    setState('disabled');
    return;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pullAll({ onKeyLoaded }).catch(() => {});
  });
  window.addEventListener('focus', () => pullAll({ onKeyLoaded }).catch(() => {}));
  window.addEventListener('online', () => {
    setState('idle');
    pullAll({ onKeyLoaded }).catch(() => {});
    syncNow().catch(() => {});
  });
  window.addEventListener('offline', () => setState('offline'));

  startPeriodicPull({ onKeyLoaded });

  // Probe session + initial pull. Failing here is non-fatal (localStorage cache wins).
  try {
    await whoAmI();
    await pullAll({ onKeyLoaded });
  } catch (e) {
    console.warn('[cloudSync] init: not signed in yet, deferring pull:', e.message);
  }
}

export function shutdown() {
  stopPeriodicPull();
  for (const t of _pushTimers.values()) clearTimeout(t);
  _pushTimers.clear();
  _latestValue.clear();
  _state.dirtyKeys.clear();
  setState('disabled');
}
