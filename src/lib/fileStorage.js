// File System Access API wrapper.
// User picks a folder once; we mirror every app data key to a JSON file inside it.
// localStorage stays as the fast cache; the folder is the source of truth when connected.
//
// Compatibility: Chromium-based browsers (Chrome, Edge, Brave, Opera).
// Falls back gracefully — call sites should treat "not supported" / "not connected" as no-op.

import { KEYS } from './storage';

const DB_NAME = 'adhd-os-fs';
const DB_VERSION = 1;
const STORE = 'handles';
const HANDLE_KEY = 'dir';

let dirHandle = null;
let _suppressMirror = false; // true during initial sync-out to avoid feedback loop

// ===== IndexedDB plumbing for persisting the directory handle =====

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGet() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(HANDLE_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function dbDelete() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ===== Public API =====

export function isSupported() {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export function isConnected() {
  return dirHandle !== null;
}

/**
 * Status snapshot for the UI.
 * Returns: { connected, name, needsPermission, error }
 */
export async function getStatus() {
  if (!isSupported()) return { connected: false, name: null, needsPermission: false, error: null };
  if (dirHandle) {
    try {
      const perm = await dirHandle.queryPermission({ mode: 'readwrite' });
      if (perm === 'granted') return { connected: true, name: dirHandle.name, needsPermission: false, error: null };
    } catch {}
  }
  const stored = await dbGet().catch(() => null);
  if (stored) {
    try {
      const perm = await stored.queryPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        dirHandle = stored;
        return { connected: true, name: stored.name, needsPermission: false, error: null };
      }
      return { connected: false, name: stored.name, needsPermission: true, error: null };
    } catch (e) {
      return { connected: false, name: null, needsPermission: false, error: e.message };
    }
  }
  return { connected: false, name: null, needsPermission: false, error: null };
}

/**
 * Show the OS folder picker and persist the handle.
 * Must be called in response to a user gesture (click).
 */
export async function connectFolder() {
  if (!isSupported()) throw new Error('File System Access API not supported in this browser');
  const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'adhd-os-data', startIn: 'documents' });
  // Verify we got readwrite
  const perm = await handle.queryPermission({ mode: 'readwrite' });
  if (perm !== 'granted') {
    const req = await handle.requestPermission({ mode: 'readwrite' });
    if (req !== 'granted') throw new Error('Read/write permission denied');
  }
  await dbPut(handle);
  dirHandle = handle;
  return handle;
}

/**
 * Re-request permission on a previously-stored handle. Must be in a user gesture.
 * Returns true if access was granted.
 */
export async function requestPermission() {
  if (!isSupported()) return false;
  const stored = dirHandle || (await dbGet().catch(() => null));
  if (!stored) return false;
  try {
    const perm = await stored.requestPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      dirHandle = stored;
      return true;
    }
  } catch {}
  return false;
}

/**
 * Forget the connected folder. Files remain; we just lose the handle.
 */
export async function disconnectFolder() {
  dirHandle = null;
  await dbDelete().catch(() => {});
}

/** Try to silently restore a previously-granted handle. Returns true on success. */
export async function tryRestore() {
  if (!isSupported()) return false;
  const stored = await dbGet().catch(() => null);
  if (!stored) return false;
  try {
    const perm = await stored.queryPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      dirHandle = stored;
      return true;
    }
  } catch {}
  return false;
}

// ===== Per-file IO =====

/** "adhd-os:tasks" → "tasks.json"  */
export function keyToFile(key) {
  return key.replace(/^adhd-os:/, '') + '.json';
}

// Per-file coalescing write queue.
// Multiple safeSet calls for the same key collapse into "write the latest,
// then if newer data arrived during the write, write the newest of those."
// Eliminates the createWritable race when rapid changes hit the same file.
const _pending = new Map(); // filename -> { latest: data, writing: bool }
const SENTINEL_NONE = Symbol('none');

async function _flushPending(filename) {
  const entry = _pending.get(filename);
  if (!entry || entry.writing) return;
  entry.writing = true;
  try {
    while (entry.latest !== SENTINEL_NONE) {
      const data = entry.latest;
      entry.latest = SENTINEL_NONE; // claim before the await
      try {
        const file = await dirHandle.getFileHandle(filename, { create: true });
        const writable = await file.createWritable();
        await writable.write(JSON.stringify(data, null, 2));
        await writable.close();
      } catch (e) {
        console.error('[fileStorage] write failed', filename, e);
      }
      // If new data arrived during the write, loop and write it; else stop.
    }
  } finally {
    entry.writing = false;
    if (entry.latest === SENTINEL_NONE) _pending.delete(filename);
  }
}

export async function writeJson(filename, data) {
  if (!dirHandle) return false;
  if (_suppressMirror) return false;
  const existing = _pending.get(filename);
  if (existing) {
    // Coalesce: replace any in-flight-or-queued data with the newest.
    existing.latest = data;
    if (!existing.writing) _flushPending(filename);
    return true;
  }
  _pending.set(filename, { latest: data, writing: false });
  _flushPending(filename);
  return true;
}

/**
 * Returns the file's last-modified timestamp (ms since epoch), or null if missing.
 * Used by the storage layer to detect "disk is older than my last write" on reconnect.
 */
export async function getLastModified(filename) {
  if (!dirHandle) return null;
  try {
    const fileHandle = await dirHandle.getFileHandle(filename);
    const file = await fileHandle.getFile();
    return file.lastModified || null;
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    return null;
  }
}

export async function readJson(filename) {
  if (!dirHandle) return null;
  try {
    const file = await dirHandle.getFileHandle(filename);
    const blob = await file.getFile();
    const text = await blob.text();
    if (!text.trim()) return null;
    return JSON.parse(text);
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    console.error('[fileStorage] read failed', filename, e);
    return null;
  }
}

export async function writeForKey(key, data) {
  return writeJson(keyToFile(key), data);
}

export async function readForKey(key) {
  return readJson(keyToFile(key));
}

export async function getLastModifiedForKey(key) {
  return getLastModified(keyToFile(key));
}

/**
 * Pull every known key from disk into memory. Returns a { key: value } object.
 * Missing files come back as null; the caller decides whether to keep the in-memory state.
 */
export async function readAllToObject() {
  const out = {};
  for (const key of Object.values(KEYS)) {
    out[key] = await readForKey(key);
  }
  return out;
}

/**
 * One-shot: write everything currently in localStorage to the folder.
 * Useful after the user connects an empty folder for the first time.
 */
export async function syncAllFromLocalStorage() {
  if (!isConnected()) return;
  for (const key of Object.values(KEYS)) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) continue;
      let parsed;
      try { parsed = JSON.parse(raw); } catch { parsed = raw; }
      await writeForKey(key, parsed);
    } catch (e) {
      console.error('[fileStorage] initial sync failed for', key, e);
    }
  }
}

export function suppressMirror(flag) {
  _suppressMirror = !!flag;
}

// ===== Attachments =====
//
// Layout inside the connected folder:
//   attachments/
//     <entityKey>/         e.g. "books", "notes"
//       <entityId>/        e.g. "b-xyz123"
//         <attachmentId>-<filename>
//
// We never overwrite — every attachment lives at its own path. Deletes are
// per-file. The directory tree is created lazily on first write.

const ATTACH_ROOT = 'attachments';

async function getOrCreateDir(parent, name) {
  return parent.getDirectoryHandle(name, { create: true });
}

async function getDir(parent, name) {
  try {
    return await parent.getDirectoryHandle(name);
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    throw e;
  }
}

/**
 * Write the bytes of `file` into the connected folder.
 * @param entityKey  e.g. 'books'
 * @param entityId   e.g. 'b-abc'
 * @param filename   e.g. 'a-xyz-Book.pdf'
 * @param file       File or Blob
 * @returns relative path string (for storing in the entity payload)
 */
export async function writeAttachment(entityKey, entityId, filename, file) {
  if (!dirHandle) throw new Error('No connected folder');
  const root = await getOrCreateDir(dirHandle, ATTACH_ROOT);
  const byKind = await getOrCreateDir(root, entityKey);
  const byEntity = await getOrCreateDir(byKind, entityId);
  const fh = await byEntity.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  await writable.write(file);
  await writable.close();
  return `${ATTACH_ROOT}/${entityKey}/${entityId}/${filename}`;
}

/** Returns a Blob for the attachment, or null if missing / folder disconnected. */
export async function readAttachmentBlob(entityKey, entityId, filename) {
  if (!dirHandle) return null;
  const root = await getDir(dirHandle, ATTACH_ROOT);
  if (!root) return null;
  const byKind = await getDir(root, entityKey);
  if (!byKind) return null;
  const byEntity = await getDir(byKind, entityId);
  if (!byEntity) return null;
  try {
    const fh = await byEntity.getFileHandle(filename);
    return await fh.getFile();
  } catch (e) {
    if (e.name === 'NotFoundError') return null;
    console.error('[fileStorage] attachment read failed', filename, e);
    return null;
  }
}

/** Best-effort delete of one attachment file. Silent if already gone. */
export async function deleteAttachment(entityKey, entityId, filename) {
  if (!dirHandle || !filename) return;
  const root = await getDir(dirHandle, ATTACH_ROOT);
  if (!root) return;
  const byKind = await getDir(root, entityKey);
  if (!byKind) return;
  const byEntity = await getDir(byKind, entityId);
  if (!byEntity) return;
  try {
    await byEntity.removeEntry(filename);
  } catch (e) {
    if (e.name !== 'NotFoundError') console.error('[fileStorage] attachment delete failed', filename, e);
  }
}
