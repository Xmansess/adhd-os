// Shared attachment ingestion + display helpers.
//
// Two storage kinds:
//   - 'inline':   small files stored as base64 dataUrl in the entity payload.
//                 Works without a connected folder. 1 MB cap so the entity JSON
//                 doesn't blow up.
//   - 'disk':     when a folder is connected, the bytes live in
//                 `<folder>/attachments/<entityKey>/<entityId>/<id>-<filename>`
//                 and the entity payload only stores metadata + a relative path.
//                 No size cap (well, the OS's cap).
//
// Back-compat: attachments created before this refactor lack a `kind` field
// and have `dataUrl` set — those are treated as `kind: 'inline'` implicitly.

import { isConnected, writeAttachment, deleteAttachment, readAttachmentBlob } from './fileStorage';

// Per-attachment cap for INLINE storage. Disk storage is uncapped.
export const MAX_INLINE_ATTACHMENT_BYTES = 1024 * 1024;

// Total budget for inline attachments per entity — guards against ten 900 KB
// files quietly bloating one note past localStorage's ~5 MB ceiling.
export const MAX_INLINE_TOTAL_BYTES = 4 * 1024 * 1024;

/** Format bytes like "812 KB" / "2.3 MB" — used in lists + error messages. */
export function formatBytes(n) {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.ceil(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function genAttachmentId() {
  return 'a-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function classifyType(file) {
  return file.type?.startsWith('image/') ? 'image' : 'file';
}

/**
 * Ingest a single File into an attachment record.
 *
 * @param {File} file
 * @param {object} opts
 * @param {string} opts.entityKey   - 'notes' | 'books' | ... (sub-folder name)
 * @param {string} opts.entityId    - id of the parent entity (per-entity folder)
 * @param {number} [opts.existingTotal] - sum of sizes for current inline attachments on this entity
 * @returns {Promise<{ok: true, attachment} | {ok: false, error: string}>}
 */
export async function ingestAttachment(file, { entityKey, entityId, existingTotal = 0 }) {
  if (!file) return { ok: false, error: 'No file.' };

  const id = genAttachmentId();
  const base = {
    id,
    name: file.name,
    type: classifyType(file),
    mime: file.type || 'application/octet-stream',
    size: file.size,
  };

  // Prefer disk when a folder is connected — bigger files welcome.
  if (isConnected()) {
    try {
      const path = await writeAttachment(entityKey, entityId, `${id}-${file.name}`, file);
      return { ok: true, attachment: { ...base, kind: 'disk', path } };
    } catch (e) {
      console.error('[attachments] disk write failed, falling back to inline', e);
      // fall through to inline path
    }
  }

  // Inline fallback path. Enforce both the per-file and per-entity caps.
  if (file.size > MAX_INLINE_ATTACHMENT_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" is ${formatBytes(file.size)} — over the ${formatBytes(MAX_INLINE_ATTACHMENT_BYTES)} inline limit. Connect a folder in Settings to attach bigger files.`,
    };
  }
  if (existingTotal + file.size > MAX_INLINE_TOTAL_BYTES) {
    return {
      ok: false,
      error: `Adding "${file.name}" would push this item over the ${formatBytes(MAX_INLINE_TOTAL_BYTES)} inline-attachments budget. Connect a folder in Settings to keep more.`,
    };
  }

  // Read into a dataUrl.
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
    reader.readAsDataURL(file);
  }).catch((e) => {
    console.error('[attachments] readAsDataURL failed', e);
    return null;
  });

  if (!dataUrl) return { ok: false, error: `Couldn't read "${file.name}".` };

  return { ok: true, attachment: { ...base, kind: 'inline', dataUrl } };
}

/**
 * Remove an attachment cleanly — deletes the disk file when needed. The caller
 * still has to drop the entry from the entity's attachments array.
 */
export async function purgeAttachment(attachment, { entityKey, entityId }) {
  if (!attachment) return;
  if (attachment.kind === 'disk') {
    try {
      await deleteAttachment(entityKey, entityId, attachment.path?.split('/').pop());
    } catch (e) {
      console.error('[attachments] disk delete failed', e);
    }
  }
  // Inline attachments evaporate when the entity JSON is rewritten without them.
}

/**
 * Return a URL usable in <img src=> or <a href=>. For inline attachments this
 * is the stored dataUrl. For disk attachments we fetch the file and create an
 * object URL — caller is responsible for calling revokeObjectURL eventually.
 */
export async function getAttachmentUrl(attachment, { entityKey, entityId }) {
  if (!attachment) return null;
  // Back-compat: pre-kind attachments have dataUrl.
  if (attachment.kind === 'inline' || (!attachment.kind && attachment.dataUrl)) {
    return attachment.dataUrl;
  }
  if (attachment.kind === 'disk') {
    try {
      const filename = attachment.path?.split('/').pop();
      const blob = await readAttachmentBlob(entityKey, entityId, filename);
      if (!blob) return null;
      return URL.createObjectURL(blob);
    } catch (e) {
      console.error('[attachments] read failed', e);
      return null;
    }
  }
  return null;
}
