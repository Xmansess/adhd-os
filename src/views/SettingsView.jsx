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

  // Detect overlap with siblings (ignoring this block itself)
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
    <div className="bg-stone-50 rounded-xl p-3 space-y-2">
      <div>
        <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">Block name</label>
        <input
          type="text"
          autoFocus
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={`e.g. ${placeholderExample}`}
          className="w-full px-3 py-2 bg-white rounded-lg outline-none text-stone-800 placeholder:text-stone-400 text-sm border border-stone-200"
        />
        <div className="text-[10px] text-stone-400 mt-1">
          Call it what you actually do at that time. "Morning" is fine; "Wake-up + coffee + journal" is better.
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">Start</label>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="w-full px-3 py-2 bg-white rounded-lg outline-none text-stone-800 text-sm border border-stone-200 tabular-nums" />
        </div>
        <div className="flex-1">
          <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">End</label>
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full px-3 py-2 bg-white rounded-lg outline-none text-stone-800 text-sm border border-stone-200 tabular-nums" />
        </div>
      </div>
      {isInverted && (
        <div className="flex items-start gap-2 p-2 bg-rose-50 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 mt-0.5" />
          <span className="text-xs text-rose-700">End must be after start.</span>
        </div>
      )}
      {overlap && (
        <div className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
          <span className="text-xs text-amber-800">Overlaps with <strong>{overlap.label}</strong> ({overlap.start}–{overlap.end}).</span>
        </div>
      )}
      <div>
        <label className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">Color</label>
        <div className="flex gap-1.5 flex-wrap">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-lg bg-${c}-400 hover:bg-${c}-500 border-2 transition ${color === c ? 'border-stone-800' : 'border-transparent'}`}
              title={c}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={save} disabled={isInverted || !label.trim()} className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-sm font-medium">
          Save
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Cancel</button>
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

  // Sort blocks by start time for display + storage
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
        // Write current state out so the folder is populated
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <SettingsIcon className="w-4 h-4" /> Settings
        </h2>
      </div>

      {/* === Time blocks === */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-stone-800">Time blocks</h3>
            <p className="text-xs text-stone-500 mt-0.5">Your day, divided how you actually live it. Sorted by start time automatically.</p>
          </div>
          {!addingBlock && (
            <button onClick={() => setAddingBlock(true)} className="text-sm text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add block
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

        <div className="space-y-2">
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
                  <div className="flex items-center gap-2 pl-4 py-1 text-[10px] text-stone-400 uppercase tracking-wider">
                    <div className="w-2 border-t border-dashed border-stone-300" />
                    {gapLabel} gap
                  </div>
                )}
                {overlapsPrev && (
                  <div className="flex items-center gap-1.5 pl-4 py-1 text-[10px] text-amber-700">
                    <AlertCircle className="w-3 h-3" />
                    Overlaps with previous block
                  </div>
                )}
                <div className="bg-stone-50 rounded-xl p-3 flex items-center gap-3 group">
                  <div className={`w-2 h-12 rounded-full bg-${color}-400 flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-stone-800 text-sm truncate">{b.label}</div>
                    <div className="text-xs text-stone-500 tabular-nums">
                      {b.start} – {b.end}
                      {durationLabel && <span className="text-stone-400 ml-2">· {durationLabel}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button onClick={() => setEditingId(b.id)} className="p-1.5 hover:bg-white rounded-lg text-stone-400 hover:text-stone-700 transition"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => { if (confirm(`Remove "${b.label}"?`)) removeBlock(b.id); }} className="p-1.5 hover:bg-white rounded-lg text-stone-400 hover:text-rose-600 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {sortedBlocks.length === 0 && (
          <div className="text-center text-xs text-stone-400 py-4">
            No blocks. <button onClick={resetDefaults} className="text-orange-600 hover:text-orange-700 underline">Restore defaults</button>
          </div>
        )}

        {sortedBlocks.length > 0 && (
          <div className="mt-4 pt-4 border-t border-stone-100 flex items-center justify-end text-xs">
            <button onClick={resetDefaults} className="text-stone-500 hover:text-stone-700">Reset to defaults</button>
          </div>
        )}
      </section>

      {/* === Storage === */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5">
        <div className="flex items-center gap-2 mb-1">
          <HardDrive className="w-4 h-4 text-stone-500" />
          <h3 className="text-sm font-semibold text-stone-800">Storage</h3>
        </div>
        <p className="text-xs text-stone-500 mb-4">
          By default the app caches data in this browser's localStorage. Connect a folder to mirror everything as real JSON files on your laptop — so your data survives browser clears and you can back it up, sync it, or read it.
        </p>

        {!fsSupported ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800">
              <div className="font-semibold mb-1">Folder storage not available in this browser.</div>
              The File System Access API is supported in Chromium-based browsers (Chrome, Edge, Brave, Opera). Falling back to localStorage. Use the JSON backup button below.
            </div>
          </div>
        ) : fsStatus.connected ? (
          <div className="space-y-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
                <FolderOpen className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs uppercase tracking-wider text-emerald-700 font-semibold">Connected</div>
                <div className="text-sm font-medium text-stone-800 truncate">{fsStatus.name}</div>
              </div>
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => onReloadFromDisk?.()} className="flex-1 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium">
                Reload from folder
              </button>
              <button onClick={handleDisconnect} className="px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Disconnect</button>
            </div>
            <div className="text-[10px] text-stone-400 leading-relaxed">
              Files written: tasks.json · habits.json · notes.json · books.json · goals.json · projects.json · transactions.json · recurring.json · wishlist.json · categories.json · money-settings.json · time-blocks.json · top3.json · focus.json · book-progress.json · goal-progress.json
            </div>
          </div>
        ) : fsStatus.needsPermission ? (
          <div className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-800">
                Folder previously connected, but the browser needs you to re-grant access this session. Click below.
              </div>
            </div>
            <button onClick={handleReconnect} className="w-full px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
              <FolderOpen className="w-4 h-4" /> Grant access
            </button>
            <button onClick={handleDisconnect} className="w-full px-3 py-2 text-stone-500 hover:text-stone-700 text-sm">Forget folder</button>
          </div>
        ) : (
          <button onClick={handleConnect} className="w-full px-3 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
            <Folder className="w-4 h-4" /> Connect a folder for storage
          </button>
        )}

        {fsStatus.error && (
          <div className="mt-3 bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-start gap-2">
            <X className="w-3.5 h-3.5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-rose-700 flex-1">{fsStatus.error}</div>
            <button onClick={() => setFsStatus((s) => ({ ...s, error: null }))} className="text-rose-400 hover:text-rose-700"><X className="w-3 h-3" /></button>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-stone-100">
          <div className="text-xs text-stone-500 mb-2">Alternative: download a one-shot snapshot.</div>
          <button onClick={handleExportJsonBackup} className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium transition">
            Export backup (single JSON)
          </button>
        </div>
      </section>
    </div>
  );
}
