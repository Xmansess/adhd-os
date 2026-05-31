// Sync mode resolver. Three modes:
//   'local-only'  — localStorage only. No network.
//   'github'      — localStorage + GitHub-backed sync (lib/syncEngine.js).
//   'cloud'       — localStorage + ADHD OS cloud account (lib/cloudSync.js).
//
// Default: 'cloud' for production builds (the deployed app serves the frontend
// and backend on the same origin, so cloud sync works out of the box) or when a
// cloud API URL is baked in (VITE_CLOUD_API_URL). Local `npm run dev` defaults
// to 'local-only' so dev without a running backend stays offline-friendly.
//
// Stored in its own localStorage key (NOT in KEYS, so it never syncs to GitHub
// or the cloud — it's a device-local preference). Same pattern as the device-
// local lastOpenedAt for the return ritual.

const MODE_KEY = 'adhd-os:sync-mode';
const CLOUD_API_KEY = 'adhd-os:cloud:api-url';
const VALID_MODES = new Set(['local-only', 'github', 'cloud']);

/** The default mode when the user hasn't explicitly picked one. Cloud for
 *  production builds (or when a backend URL is configured), local-only in dev. */
function defaultMode() {
  return import.meta.env.PROD || import.meta.env.VITE_CLOUD_API_URL
    ? 'cloud'
    : 'local-only';
}

/** Returns the current sync mode for this device. Falls back to the build
 *  default (cloud in production, local-only in dev) when none is stored. */
export function getSyncMode() {
  try {
    const v = window.localStorage?.getItem(MODE_KEY);
    return VALID_MODES.has(v) ? v : defaultMode();
  } catch {
    return defaultMode();
  }
}

/** Persist the mode for this device. Validates against the allowed set. */
export function setSyncMode(mode) {
  if (!VALID_MODES.has(mode)) throw new Error(`unknown sync mode: ${mode}`);
  try { window.localStorage?.setItem(MODE_KEY, mode); } catch {}
}

// ---------------------------------------------------------------------------
// First-run choice tracking.
//
// getSyncMode() always returns a default, so "the user never picked a mode" is
// indistinguishable from "the mode happens to equal the default" without a
// separate flag. CHOSEN_KEY records that an explicit choice was made (on the
// first-run picker, or by switching modes in Settings).
// ---------------------------------------------------------------------------

const CHOSEN_KEY = 'adhd-os:sync-mode:chosen';
const REPICK_KEY = 'adhd-os:sync-mode:repick';

/** Has the user explicitly chosen a storage mode on this device?
 *  Returns true on a localStorage failure so a broken storage layer can never
 *  trap the user behind a first-run gate they cannot dismiss. */
export function hasChosenMode() {
  try {
    return window.localStorage?.getItem(CHOSEN_KEY) === 'true';
  } catch {
    return true;
  }
}

/** Record that the user has made an explicit storage choice. Idempotent. */
export function markModeChosen() {
  try { window.localStorage?.setItem(CHOSEN_KEY, 'true'); } catch {}
}

/** Clear the choice (mode + chosen flag). */
export function resetModeChoice() {
  try {
    window.localStorage?.removeItem(CHOSEN_KEY);
    window.localStorage?.removeItem(MODE_KEY);
  } catch {}
}

/** Explicitly ask to re-pick the storage mode. Clears the current choice AND
 *  sets a one-shot flag so the picker is shown even for an existing device
 *  (which would otherwise be auto-skipped by isExistingUser). Used by the
 *  "use a different storage mode" escape hatch on the sign-in screen. */
export function requestRepick() {
  resetModeChoice();
  try { window.localStorage?.setItem(REPICK_KEY, 'true'); } catch {}
}

/** Is a re-pick pending? When true the gate shows the picker unconditionally. */
export function isRepickRequested() {
  try { return window.localStorage?.getItem(REPICK_KEY) === 'true'; } catch { return false; }
}

/** Clear the re-pick flag (called once a new mode is committed). */
export function clearRepick() {
  try { window.localStorage?.removeItem(REPICK_KEY); } catch {}
}

/** Was ADHD OS used on this device before the first-run picker shipped?
 *  An existing device has at least one `adhd-os:` localStorage entry other than
 *  our own chosen flag: app data (KEYS), a previously set sync mode, a GitHub
 *  token, etc. These users must skip the picker so their data is never
 *  disrupted. Scanning by prefix avoids importing KEYS from storage.js (which
 *  would create a circular dependency). Fails safe (skip picker) on error. */
export function isExistingUser() {
  try {
    const ls = window.localStorage;
    if (!ls) return false;
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith('adhd-os:') && k !== CHOSEN_KEY && k !== REPICK_KEY) return true;
    }
    return false;
  } catch {
    return true;
  }
}

/** Cloud API base URL. Resolution order:
 *   1. a URL the user typed in Settings (for split frontend/backend hosting),
 *   2. the Vite env var VITE_CLOUD_API_URL baked in at build time,
 *   3. the current page origin — correct for our production deploy, where nginx
 *      serves the frontend and proxies /api + /auth to the backend on the same
 *      host. In dev (Vite server) this falls back to the dev origin, which is
 *      fine because dev defaults to local-only. */
export function getCloudApiUrl() {
  try {
    const stored = window.localStorage?.getItem(CLOUD_API_KEY);
    if (stored) return stored;
  } catch {}
  if (import.meta.env.VITE_CLOUD_API_URL) return import.meta.env.VITE_CLOUD_API_URL;
  try {
    return window.location?.origin || '';
  } catch {
    return '';
  }
}

export function setCloudApiUrl(url) {
  try { window.localStorage?.setItem(CLOUD_API_KEY, url || ''); } catch {}
}
