import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Plus, Trash2, Edit2, AlertCircle, HardDrive, Folder, FolderOpen, X, Check } from 'lucide-react';
import { DEFAULT_TIME_BLOCKS } from '../lib/storage';
import { parseHM } from '../lib/helpers';
import * as fs from '../lib/fileStorage';

const COLOR_OPTIONS = ['amber', 'orange', 'rose', 'sky', 'indigo', 'emerald', 'purple', 'stone'];

const BLOCK_EXAMPLES = [
  'Wake up routine', 'Deep work', 'Lunch + walk', 'Workout',
  'Admin', 'Wind down', 'Reading', 'Family time',
];

function BlockEditor({ block, existingBlocks, onSave, onCancel }) {
  const [label, setLabel] = useState(block.label);
  const [start, setStart] = useState(block.start);
  const [end, setEnd] = useState(block.end);
  const [color, setColor] = useState(block.color || 'orange');

  const startMin = parseHM(start);
  const endMin = parseHM(end);
  const isInverted = startMin !== null && endMin !== null && endMin <= startMin;

  const overlap = (() => {
    if (startMin === null || endMin === null || isInverted) return null;
    for (const b of existingBlocks) {
      if (b.id === block.id) continue;
      const s = parseHM(b.start), e = parseHM(b.end);
      if (s === null || e === null) continue;
      if (startMin < e && endMin > s) return b;
    }
    return null;
  })();

  const save = () => {
    if (!label.trim() || !start || !end) return;
    if (isInverted) return;
    onSave({ label: label.trim(), start, end, color });
  };

  const placeholderExample = BLOCK_EXAMPLES[Math.floor(Math.random() * BLOCK_EXAMPLES.length)];

  return (
    <div className="pn-card p-4 space-y-3">
      <div>
        <label className="eyebrow block mb-1">Block name</label>
        <input
          type="text" autoFocus value={label} onChange={(e) => setLabel(e.target.value)}
          placeholder={`e.g. ${placeholderExample}`}
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[16px]"
        />
        <div className="text-[11px] text-ink-300 italic mt-1">
          Call it what you actually do at that time. "Morning" is fine; "Wake-up + coffee + journal" is better.
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="eyebrow block mb-1">Start</label>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm tabular-nums font-mono" />
        </div>
        <div className="flex-1">
          <label className="eyebrow block mb-1">End</label>
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm tabular-nums font-mono" />
        </div>
      </div>
      {isInverted && (
        <div className="flex items-start gap-2 p-2 border border-oxblood-200 bg-oxblood-50">
          <AlertCircle className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
          <span className="text-[12px] text-oxblood-500 italic">End must be after start.</span>
        </div>
      )}
      {overlap && (
        <div className="flex items-start gap-2 p-2 border border-paper-400 bg-paper-200/40">
          <AlertCircle className="w-3.5 h-3.5 text-ink-500 flex-shrink-0 mt-0.5" />
          <span className="text-[12px] text-ink-500 italic">Overlaps with <strong className="not-italic font-medium text-ink">{overlap.label}</strong> ({overlap.start}–{overlap.end}).</span>
        </div>
      )}
      <div>
        <label className="eyebrow block mb-1">Color</label>
        <div className="flex gap-1.5 flex-wrap">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-6 h-6 rounded-notebook bg-${c}-400 hover:bg-${c}-500 border-2 transition ${color === c ? 'border-ink' : 'border-transparent'}`}
              title={c}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} disabled={isInverted || !label.trim()} className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[14px]">
          Save
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
      </div>
    </div>
  );
}

function formatGap(mins) {
  if (mins <= 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function sortByStart(blocks) {
  return [...blocks].sort((a, b) => {
    const sa = parseHM(a.start) ?? 0;
    const sb = parseHM(b.start) ?? 0;
    return sa - sb;
  });
}

export default function SettingsView({ timeBlocks, setTimeBlocks, onReloadFromDisk }) {
  const [addingBlock, setAddingBlock] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const sortedBlocks = sortByStart(timeBlocks);

  const addBlock = (patch) => {
    const next = sortByStart([...timeBlocks, { id: 'b-' + Date.now().toString(36), ...patch }]);
    setTimeBlocks(next);
  };
  const updateBlock = (id, patch) => {
    const next = sortByStart(timeBlocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setTimeBlocks(next);
  };
  const removeBlock = (id) => setTimeBlocks(timeBlocks.filter((b) => b.id !== id));
  const resetDefaults = () => {
    if (!confirm('Reset time blocks to defaults? Your custom blocks will be lost.')) return;
    setTimeBlocks(DEFAULT_TIME_BLOCKS);
  };

  // === File storage UI state ===
  const [fsSupported] = useState(fs.isSupported());
  const [fsStatus, setFsStatus] = useState({ connected: false, name: null, needsPermission: false, error: null });

  const refreshFsStatus = async () => {
    if (!fsSupported) {
      setFsStatus({ connected: false, name: null, needsPermission: false, error: null });
      return;
    }
    const status = await fs.getStatus();
    setFsStatus(status);
  };

  useEffect(() => { refreshFsStatus(); }, []);

  const handleConnect = async () => {
    try {
      await fs.connectFolder();
      await refreshFsStatus();
      if (confirm('Folder connected. Load saved data from this folder now? (Choose Cancel to instead write your current data to the folder.)')) {
        await onReloadFromDisk?.();
      } else {
        await fs.syncAllFromLocalStorage();
      }
    } catch (e) {
      setFsStatus((s) => ({ ...s, error: e.message }));
    }
  };

  const handleReconnect = async () => {
    try {
      const ok = await fs.requestPermission();
      if (ok) await refreshFsStatus();
    } catch (e) {
      setFsStatus((s) => ({ ...s, error: e.message }));
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Disconnect folder? Data stays in the folder and in this browser. Future changes will only write to the browser until you reconnect.')) return;
    await fs.disconnectFolder();
    await refreshFsStatus();
  };

  const handleExportJsonBackup = () => {
    const dump = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('adhd-os:')) {
        try { dump[k] = JSON.parse(localStorage.getItem(k)); } catch { dump[k] = localStorage.getItem(k); }
      }
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adhd-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10">
      <h1 className="font-display italic text-[28px] text-ink flex items-center gap-3">
        <SettingsIcon className="w-5 h-5 text-oxblood-500" /> Settings
      </h1>

      {/* === Time blocks === */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <h2 className="font-display italic text-[22px] text-ink">Time blocks</h2>
            <p className="text-[12px] text-ink-500 mt-0.5 italic">
              Your day, divided how you actually live it. Sorted by start time automatically.
            </p>
          </div>
          {!addingBlock && (
            <button onClick={() => setAddingBlock(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add a block
            </button>
          )}
        </div>

        {addingBlock && (
          <div className="mb-3">
            <BlockEditor
              block={{ label: '', start: '09:00', end: '12:00', color: 'orange' }}
              existingBlocks={timeBlocks}
              onSave={(patch) => { addBlock(patch); setAddingBlock(false); }}
              onCancel={() => setAddingBlock(false)}
            />
          </div>
        )}

        <div>
          {sortedBlocks.map((b, i) => {
            if (editingId === b.id) {
              return (
                <BlockEditor
                  key={b.id}
                  block={b}
                  existingBlocks={timeBlocks}
                  onSave={(patch) => { updateBlock(b.id, patch); setEditingId(null); }}
                  onCancel={() => setEditingId(null)}
                />
              );
            }
            const startMin = parseHM(b.start);
            const endMin = parseHM(b.end);
            const prev = sortedBlocks[i - 1];
            const prevEndMin = prev ? parseHM(prev.end) : null;
            const gapMins = prev && prevEndMin !== null && startMin !== null ? startMin - prevEndMin : 0;
            const overlapsPrev = gapMins < 0;
            const gapLabel = gapMins > 0 ? formatGap(gapMins) : null;

            const durationMins = startMin !== null && endMin !== null ? endMin - startMin : 0;
            const durationLabel = durationMins > 0 ? formatGap(durationMins) : null;
            const color = b.color || 'orange';

            return (
              <div key={b.id}>
                {gapLabel && (
                  <div className="flex items-center gap-2 pl-3 py-1 font-mono text-[10px] text-ink-300 tracking-[.1em] uppercase tabular-nums">
                    <span className="border-t border-dashed border-paper-400 w-3" />
                    {gapLabel} gap
                  </div>
                )}
                {overlapsPrev && (
                  <div className="flex items-center gap-1.5 pl-3 py-1 font-display italic text-[11px] text-oxblood-500">
                    <AlertCircle className="w-3 h-3" />
                    overlaps with previous block
                  </div>
                )}
                <div className="group py-3 grid grid-cols-[12px_1fr_auto] gap-3 items-center border-b border-paper-300/60">
                  <div className={`w-2 h-10 rounded-full bg-${color}-400 flex-shrink-0`} />
                  <div className="min-w-0">
                    <div className="font-display italic text-[16px] text-ink truncate">{b.label}</div>
                    <div className="font-mono text-[11px] text-ink-300 tabular-nums">
                      {b.start} – {b.end}
                      {durationLabel && <span className="text-ink-300/60 ml-2">· {durationLabel}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button onClick={() => setEditingId(b.id)} className="p-1.5 text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { if (confirm(`Remove "${b.label}"?`)) removeBlock(b.id); }} className="p-1.5 text-ink-300 hover:text-oxblood-500 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {sortedBlocks.length === 0 && (
          <div className="text-center text-[12px] text-ink-300 italic py-4">
            No blocks. <button onClick={resetDefaults} className="text-oxblood-500 hover:text-oxblood-600 underline">Restore defaults</button>
          </div>
        )}

        {sortedBlocks.length > 0 && (
          <div className="mt-4 pt-3 flex justify-end text-[12px]">
            <button onClick={resetDefaults} className="text-ink-300 hover:text-ink font-display italic">Reset to defaults</button>
          </div>
        )}
      </section>

      {/* === Storage === */}
      <section>
        <div className="flex items-center gap-2 mb-1">
          <HardDrive className="w-4 h-4 text-ink-500" />
          <h2 className="font-display italic text-[22px] text-ink">Storage</h2>
        </div>
        <p className="text-[12px] text-ink-500 mb-4 italic">
          By default the app caches data in this browser's localStorage. Connect a folder to mirror everything as real JSON files on your laptop — so your data survives browser clears and you can back it up, sync it, or read it.
        </p>

        {!fsSupported ? (
          <div className="pn-card p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-oxblood-400 flex-shrink-0 mt-0.5" />
            <div className="text-[12px] text-ink-500">
              <div className="font-display italic text-ink mb-1">Folder storage not available in this browser.</div>
              The File System Access API is supported in Chromium-based browsers (Chrome, Edge, Brave, Opera). Falling back to localStorage. Use the JSON backup button below.
            </div>
          </div>
        ) : fsStatus.connected ? (
          <div className="space-y-3">
            <div className="pn-card p-3 flex items-center gap-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
              <FolderOpen className="w-4 h-4 text-oxblood-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="eyebrow">Connected</div>
                <div className="font-display italic text-[15px] text-ink truncate">{fsStatus.name}</div>
              </div>
              <Check className="w-4 h-4 text-oxblood-500 flex-shrink-0" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => onReloadFromDisk?.()} className="flex-1 px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook text-[13px] font-display italic transition">
                Reload from folder
              </button>
              <button onClick={handleDisconnect} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Disconnect</button>
            </div>
            <div className="font-mono text-[10px] text-ink-300 leading-relaxed">
              files: tasks · habits · notes · books · goals · projects · transactions · recurring · wishlist · categories · money-settings · time-blocks · top3 · focus · book-progress · goal-progress
            </div>
          </div>
        ) : fsStatus.needsPermission ? (
          <div className="space-y-3">
            <div className="pn-card p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-oxblood-400 flex-shrink-0 mt-0.5" />
              <div className="text-[12px] text-ink-500 italic">
                Folder previously connected, but the browser needs you to re-grant access this session. Click below.
              </div>
            </div>
            <button onClick={handleReconnect} className="w-full px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2">
              <FolderOpen className="w-3.5 h-3.5" /> Grant access
            </button>
            <button onClick={handleDisconnect} className="w-full px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Forget folder</button>
          </div>
        ) : (
          <button onClick={handleConnect} className="w-full px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2">
            <Folder className="w-4 h-4" /> Connect a folder for storage
          </button>
        )}

        {fsStatus.error && (
          <div className="mt-3 pn-card p-2.5 flex items-start gap-2" style={{ borderColor: 'var(--pn-accent-soft)' }}>
            <X className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
            <div className="text-[12px] text-oxblood-500 flex-1">{fsStatus.error}</div>
            <button onClick={() => setFsStatus((s) => ({ ...s, error: null }))} className="text-ink-300 hover:text-ink"><X className="w-3 h-3" /></button>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-paper-300/60">
          <div className="text-[12px] text-ink-500 italic mb-2">Alternative: download a one-shot snapshot.</div>
          <button onClick={handleExportJsonBackup} className="px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook text-[13px] font-display italic transition">
            Export backup (single JSON)
          </button>
        </div>
      </section>
    </div>
  );
}
