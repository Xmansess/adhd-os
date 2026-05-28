// Sync mode resolver. Three modes:
//   'local-only'  — localStorage only. No network. (Default.)
//   'github'      — localStorage + GitHub-backed sync (lib/syncEngine.js).
//   'cloud'       — localStorage + ADHD OS cloud account (lib/cloudSync.js).
//
// Stored in its own localStorage key (NOT in KEYS, so it never syncs to GitHub
// or the cloud — it's a device-local preference). Same pattern as the device-
// local lastOpenedAt for the return ritual.

const MODE_KEY = 'adhd-os:sync-mode';
const CLOUD_API_KEY = 'adhd-os:cloud:api-url';
const VALID_MODES = new Set(['local-only', 'github', 'cloud']);

/** Returns the current sync mode for this device. Defaults to 'local-only'. */
export function getSyncMode() {
  try {
    const v = window.localStorage?.getItem(MODE_KEY);
    return VALID_MODES.has(v) ? v : 'local-only';
  } catch {
    return 'local-only';
  }
}

/** Persist the mode for this device. Validates against the allowed set. */
export function setSyncMode(mode) {
  if (!VALID_MODES.has(mode)) throw new Error(`unknown sync mode: ${mode}`);
  try { window.localStorage?.setItem(MODE_KEY, mode); } catch {}
}

/** Cloud API base URL. Defaults to the backend on the same origin under /api,
 *  or the Vite env var VITE_CLOUD_API_URL when the frontend is hosted separately
 *  from the API (Cloudflare Pages frontend + Fly.io backend). */
export function getCloudApiUrl() {
  try {
    const stored = window.localStorage?.getItem(CLOUD_API_KEY);
    if (stored) return stored;
  } catch {}
  return import.meta.env.VITE_CLOUD_API_URL || '';
}

export function setCloudApiUrl(url) {
  try { window.localStorage?.setItem(CLOUD_API_KEY, url || ''); } catch {}
}
