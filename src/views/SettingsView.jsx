import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, AlertCircle, HardDrive, Folder, FolderOpen, X, Check, Coins } from 'lucide-react';
import { DEFAULT_TIME_BLOCKS } from '../lib/storage';
import { CREDIT_SOURCES } from '../lib/credits';
import TimeBlockEditor from '../components/TimeBlockEditor';
import * as fs from '../lib/fileStorage';

export default function SettingsView({ timeBlocks, setTimeBlocks, onReloadFromDisk }) {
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

      {/* === Time blocks (template) === */}
      <section>
        <div className="mb-3">
          <h2 className="font-display italic text-[22px] text-ink">Time blocks · default template</h2>
          <p className="text-[12px] text-ink-500 mt-0.5 italic">
            Your day, divided how you usually live it. Sorted by start time automatically. Days without their own custom plan use this template.
          </p>
        </div>

        <TimeBlockEditor
          blocks={timeBlocks}
          setBlocks={setTimeBlocks}
          onReset={resetDefaults}
        />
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
              files: tasks · habits · notes · books · goals · projects · transactions · recurring · wishlist · categories · money-settings · time-blocks · day-plans · top3 · focus · book-progress · goal-progress · attachments/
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

      {/* === How credits work === */}
      <section>
        <h2 className="font-display italic text-[18px] text-ink mb-2 flex items-center gap-2">
          <Coins className="w-4 h-4 text-oxblood-500" /> How credits work
        </h2>
        <p className="text-[12px] text-ink-500 italic mb-3">
          The little wax-seal badge in the top right tracks "credits" — a running total of activity. It's auto-calculated from what you actually do, nothing to maintain. The "C" stands for Credits. Click the badge for today's breakdown.
        </p>
        <div className="pn-card p-4 space-y-1.5">
          {CREDIT_SOURCES.map((s) => (
            <div key={s.key} className="flex items-center gap-3 text-[13px]">
              <span className="text-ink flex-1">{s.label}</span>
              <span className="font-mono text-ink-300 text-[11px] tabular-nums">{s.suffix}</span>
              <span className="font-display italic text-oxblood-500 w-12 text-right">+{s.value}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-ink-300 italic mt-2">
          Credits exist to nudge, not to grade. Pick whatever cadence works — there's no leaderboard.
        </p>
      </section>
    </div>
  );
}
