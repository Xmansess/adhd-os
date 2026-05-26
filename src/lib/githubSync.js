// Thin wrapper around the GitHub Contents API.
//
// One file per storage key, plus an attachments/ directory for book/note
// binaries. Auth is a fine-grained PAT scoped to one private data repo;
// callers paste it on first-run setup and we store it in localStorage.
//
// The Contents API works on small files (<1 MB practical limit per file).
// All our JSON blobs are well under that. Attachments may be larger — we
// upload them via the same endpoint but with base64-encoded binary content;
// GitHub allows up to 100 MB per file via this API (Git LFS is needed only
// past that).
//
// Rate limit budget: 5,000 authenticated requests per hour. A typical day of
// dogfooding (one device, ~50 saves, ~12 background pulls) stays well under.

import { KEYS } from './storage';

const API = 'https://api.github.com';

// --- PAT storage --------------------------------------------------------
// Per-device. Never synced to the repo itself (that would be a circular
// security disaster).
const PAT_KEY    = 'adhd-os:sync:pat';
const REPO_KEY   = 'adhd-os:sync:repo';   // "owner/name"
const BRANCH_KEY = 'adhd-os:sync:branch'; // default 'main'

export function getPat() {
  try { return window.localStorage.getItem(PAT_KEY) || ''; } catch { return ''; }
}
export function setPat(token) {
  try { window.localStorage.setItem(PAT_KEY, token || ''); } catch {}
}
export function clearPat() {
  try { window.localStorage.removeItem(PAT_KEY); } catch {}
}
export function getRepo() {
  try { return window.localStorage.getItem(REPO_KEY) || ''; } catch { return ''; }
}
export function setRepo(ownerSlashName) {
  try { window.localStorage.setItem(REPO_KEY, ownerSlashName || ''); } catch {}
}
export function getBranch() {
  try { return window.localStorage.getItem(BRANCH_KEY) || 'main'; } catch { return 'main'; }
}
export function setBranch(name) {
  try { window.localStorage.setItem(BRANCH_KEY, name || 'main'); } catch {}
}

export function isConfigured() {
  return !!(getPat() && getRepo());
}

// --- Path conventions ---------------------------------------------------
//
// Storage key "adhd-os:tasks" → file path "tasks.json".
// Storage key "adhd-os:money-settings" → file path "money-settings.json".

export function keyToPath(key) {
  return key.replace(/^adhd-os:/, '') + '.json';
}

// Attachments path: attachments/<entityKey>/<entityId>/<filename>
export function attachmentPath(entityKey, entityId, filename) {
  return `attachments/${entityKey}/${entityId}/${filename}`;
}

// --- HTTP plumbing ------------------------------------------------------

function authHeaders() {
  const pat = getPat();
  if (!pat) throw new Error('No PAT configured. Set up sync in Settings.');
  return {
    'Authorization': `Bearer ${pat}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function repoBase() {
  const repo = getRepo();
  if (!repo) throw new Error('No repo configured. Set up sync in Settings.');
  return `${API}/repos/${repo}`;
}

// Rate-limit awareness. Caller can subscribe to the most recent observed
// remaining + reset; UI can show "rate limited until 11:42" if needed.
let _lastRateLimit = { remaining: null, limit: null, resetAt: null };
export function getRateLimit() {
  return { ..._lastRateLimit };
}
function updateRateLimitFromResponse(res) {
  const remaining = parseInt(res.headers.get('x-ratelimit-remaining') || '', 10);
  const limit     = parseInt(res.headers.get('x-ratelimit-limit') || '', 10);
  const reset     = parseInt(res.headers.get('x-ratelimit-reset') || '', 10);
  if (!Number.isNaN(remaining)) _lastRateLimit.remaining = remaining;
  if (!Number.isNaN(limit))     _lastRateLimit.limit = limit;
  if (!Number.isNaN(reset))     _lastRateLimit.resetAt = reset * 1000;
}

async function ghFetch(path, opts = {}) {
  const url = `${repoBase()}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...authHeaders(),
      ...(opts.headers || {}),
    },
  });
  updateRateLimitFromResponse(res);
  return res;
}

// --- Base64 helpers (Unicode-safe) -------------------------------------

function utf8ToBase64(str) {
  // btoa() doesn't handle non-ASCII directly. TextEncoder → Uint8Array → btoa.
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\n/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// --- Connection test ---------------------------------------------------
// Used by Sync Setup to verify the PAT + repo combo before saving config.
// Pings the repo metadata endpoint. Returns { ok, status, message }.
export async function testConnection({ pat, repo, branch } = {}) {
  const usePat = pat || getPat();
  const useRepo = repo || getRepo();
  if (!usePat) return { ok: false, status: 'no-pat', message: 'No token provided.' };
  if (!useRepo || !useRepo.includes('/')) return { ok: false, status: 'bad-repo', message: 'Repo must be in "owner/name" form.' };
  try {
    const res = await fetch(`${API}/repos/${useRepo}`, {
      headers: {
        'Authorization': `Bearer ${usePat}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (res.status === 401) return { ok: false, status: 'unauthorized', message: 'Token rejected. Check that it has Contents read+write on this repo.' };
    if (res.status === 404) return { ok: false, status: 'not-found', message: `Repo "${useRepo}" not found, or token can't see it.` };
    if (!res.ok) return { ok: false, status: 'http-' + res.status, message: `Unexpected response: ${res.status}.` };
    const data = await res.json();
    if (data.private !== true) {
      return { ok: false, status: 'not-private', message: 'Repo is public. Make it private — this is your personal data.' };
    }
    return { ok: true, status: 'ok', message: `Connected to ${data.full_name}`, defaultBranch: data.default_branch };
  } catch (e) {
    return { ok: false, status: 'network', message: e.message || 'Network error.' };
  }
}

// --- Single-file read/write -------------------------------------------

/**
 * Fetch one file from the repo. Returns { content: parsed_json_or_string, sha,
 * exists } or { exists: false, sha: null } when the file doesn't yet exist.
 *
 * @param path file path inside the repo (e.g. "tasks.json")
 * @param opts { asJson: true } — try JSON.parse the content
 */
export async function getFile(path, { asJson = true } = {}) {
  const res = await ghFetch(`/contents/${encodeURIComponent(path)}?ref=${getBranch()}`);
  if (res.status === 404) {
    return { exists: false, content: null, sha: null };
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitHub GET ${path} → ${res.status}: ${text.slice(0, 200)}`);
  }
  const meta = await res.json();
  const raw = base64ToUtf8(meta.content || '');
  const content = asJson ? safeJsonParse(raw) : raw;
  return { exists: true, content, sha: meta.sha };
}

function safeJsonParse(s) {
  try { return JSON.parse(s); } catch { return null; }
}

/**
 * Write a file. If sha is provided, GitHub will reject the write if the
 * remote sha differs (conflict). Returns the new sha on success.
 *
 * @param path     file path inside the repo
 * @param content  JS value (will be JSON.stringify'd) or raw string
 * @param sha      last-known sha of the file, or null for first write
 * @param message  commit message
 * @returns { ok, sha, conflict, status, error }
 */
export async function putFile(path, content, sha, message) {
  const body = {
    message: message || `update ${path}`,
    content: utf8ToBase64(
      typeof content === 'string' ? content : JSON.stringify(content, null, 2)
    ),
    branch: getBranch(),
  };
  if (sha) body.sha = sha;
  const res = await ghFetch(`/contents/${encodeURIComponent(path)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status === 409 || res.status === 422) {
    return { ok: false, conflict: true, status: res.status };
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { ok: false, conflict: false, status: res.status, error: text.slice(0, 300) };
  }
  const data = await res.json();
  return { ok: true, sha: data.content?.sha };
}

/**
 * Delete a file. Requires the current sha.
 */
export async function deleteFile(path, sha, message) {
  const body = {
    message: message || `delete ${path}`,
    sha,
    branch: getBranch(),
  };
  const res = await ghFetch(`/contents/${encodeURIComponent(path)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { ok: false, status: res.status, error: text.slice(0, 300) };
  }
  return { ok: true };
}

// --- Binary attachment helpers -----------------------------------------
//
// PUTs the bytes of a File/Blob to attachments/<entityKey>/<entityId>/<name>.
// We don't fetch attachments through this API at view time (slow); callers
// instead get a "raw" URL pointing at GitHub's raw.githubusercontent.com,
// which serves with their own auth via short-lived signed URLs.

/** PUT attachment binary. Returns { ok, sha, path }. */
export async function putAttachment(entityKey, entityId, filename, fileOrBlob, sha) {
  const path = attachmentPath(entityKey, entityId, filename);
  const buf = await fileOrBlob.arrayBuffer();
  // base64 from bytes
  let binary = '';
  const view = new Uint8Array(buf);
  for (let i = 0; i < view.length; i++) binary += String.fromCharCode(view[i]);
  const b64 = btoa(binary);
  const body = {
    message: `upload ${path}`,
    content: b64,
    branch: getBranch(),
  };
  if (sha) body.sha = sha;
  const res = await ghFetch(`/contents/${path.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { ok: false, status: res.status, error: text.slice(0, 300) };
  }
  const data = await res.json();
  return { ok: true, sha: data.content?.sha, path };
}

/**
 * Build the URL the browser can use to fetch the raw attachment bytes.
 * Requires the PAT in the Authorization header — callers should `fetch()`
 * with that header and use the response Blob (e.g. URL.createObjectURL).
 */
export function rawAttachmentUrl(path) {
  return `${API}/repos/${getRepo()}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${getBranch()}`;
}

// --- Bulk operations ---------------------------------------------------
//
// Pull every known storage key in parallel. Returns a Map<key, {content, sha}>.
// Missing files (404) become { content: null, sha: null }. Errors throw.

export async function pullAll() {
  const entries = await Promise.all(
    Object.values(KEYS).map(async (key) => {
      const path = keyToPath(key);
      const { exists, content, sha } = await getFile(path);
      return [key, exists ? { content, sha } : { content: null, sha: null }];
    })
  );
  return new Map(entries);
}
