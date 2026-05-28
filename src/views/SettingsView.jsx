import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, AlertCircle, HardDrive, Folder, FolderOpen, X, Check, Coins, Cloud, CloudOff, RefreshCw, ArrowDown, ArrowUp, Lock } from 'lucide-react';
import { AUTH_ENABLED, lockNow, signOutCloud } from '../components/AuthGate';
import * as cloudSync from '../lib/cloudSync';
import { getSyncMode, setSyncMode, getCloudApiUrl, setCloudApiUrl } from '../lib/syncMode';
import { DEFAULT_TIME_BLOCKS, KEYS } from '../lib/storage';
import { CREDIT_SOURCES } from '../lib/credits';
import TimeBlockEditor from '../components/TimeBlockEditor';
import SyncSetupView from './SyncSetupView';
import * as fs from '../lib/fileStorage';
import * as syncEngine from '../lib/syncEngine';
import * as gh from '../lib/githubSync';

export default function SettingsView({ timeBlocks, setTimeBlocks, onReloadFromDisk, localValues }) {
  // === Cloud sync UI state ===
  const [syncStatus, setSyncStatus] = useState(() => syncEngine.getStatus());
  const [showSyncSetup, setShowSyncSetup] = useState(false);

  // === File storage UI state ===
  // All hooks declared up-front to keep order stable across renders.
  const [fsSupported] = useState(fs.isSupported());
  const [fsStatus, setFsStatus] = useState({ connected: false, name: null, needsPermission: false, error: null });

  useEffect(() => {
    const unsub = syncEngine.subscribe(setSyncStatus);
    return unsub;
  }, []);

  const syncEnabled = syncEngine.isEnabled();
  const syncRepo = gh.getRepo();
  const syncBranch = gh.getBranch();

  const handleSyncNow = async () => {
    try { await syncEngine.syncNow(); await syncEngine.pullAll(); } catch {}
  };
  const handleSyncDisconnect = () => {
    if (!confirm("Turn off cloud sync? Your local data stays. Future changes won't sync until you reconnect.")) return;
    syncEngine.setEnabled(false);
  };
  const handleSyncForget = () => {
    if (!confirm('Forget the token and repo? You\'ll need to paste them again to reconnect. Local data stays.')) return;
    syncEngine.setEnabled(false);
    gh.clearPat();
    gh.setRepo('');
    setSyncStatus(syncEngine.getStatus());
  };

  // Show sync setup as a sub-mode of Settings. Conditional render in JSX
  // below, after all hooks have been declared, to keep hook order stable.

  const resetDefaults = () => {
    if (!confirm('Reset time blocks to defaults? Your custom blocks will be lost.')) return;
    setTimeBlocks(DEFAULT_TIME_BLOCKS);
  };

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

  if (showSyncSetup) {
    return (
      <SyncSetupView
        localValues={localValues}
        onComplete={() => setShowSyncSetup(false)}
        onCancel={() => setShowSyncSetup(false)}
      />
    );
  }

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

      {/* === Storage mode === The high-level chooser. The detailed UIs below
           (GitHub Cloud sync / ADHD OS account) light up based on which mode
           is active. Switching modes is a per-device decision (local pref). */}
      <section>
        <h2 className="font-display italic text-[22px] text-ink mb-2">Storage mode</h2>
        <p className="text-[12px] text-ink-500 mb-3 italic">
          Where this device keeps your data. Local stays in this browser only. GitHub mirrors to a private repo you own. Cloud account uses the ADHD OS backend — sign in once on every device, sync happens automatically.
        </p>
        <StorageModePicker />
      </section>

      {/* === Cloud account (ADHD OS backend) === */}
      <CloudAccountSection />

      {/* === Cloud sync === */}
      <section>
        <div className="flex items-center gap-2 mb-1">
          {syncEnabled && syncStatus.state !== 'disabled' && syncStatus.state !== 'error'
            ? <Cloud className="w-4 h-4 text-oxblood-500" />
            : <CloudOff className="w-4 h-4 text-ink-500" />}
          <h2 className="font-display italic text-[22px] text-ink">GitHub sync</h2>
        </div>
        <p className="text-[12px] text-ink-500 mb-4 italic">
          Sync your data across devices via a private GitHub repo of your own. No backend, no third-party database — your data lives in JSON files in your repo. Every save is a commit you could revert.
        </p>

        {!syncEnabled ? (
          <button
            onClick={() => setShowSyncSetup(true)}
            className="w-full px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
          >
            <Cloud className="w-4 h-4" /> Set up cloud sync
          </button>
        ) : (
          <div className="space-y-3">
            <div className="pn-card p-3 flex items-center gap-3" style={{ borderColor: 'var(--pn-accent-soft)' }}>
              <Cloud className="w-4 h-4 text-oxblood-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="eyebrow">Synced to</div>
                <div className="font-mono italic text-[13px] text-ink truncate">{syncRepo} <span className="text-ink-300">/ {syncBranch}</span></div>
              </div>
              <SyncStateChip status={syncStatus} />
            </div>
            <div className="font-mono text-[10px] text-ink-300 flex items-center gap-3 flex-wrap">
              <span>last synced: {syncStatus.lastSyncedAt ? new Date(syncStatus.lastSyncedAt).toLocaleString() : 'never'}</span>
              {syncStatus.dirtyKeys && syncStatus.dirtyKeys.size > 0 && (
                <span className="text-oxblood-500">{syncStatus.dirtyKeys.size} pending</span>
              )}
              {syncStatus.rateLimit?.remaining != null && (
                <span title={`Resets at ${syncStatus.rateLimit.resetAt ? new Date(syncStatus.rateLimit.resetAt).toLocaleTimeString() : ''}`}>
                  api: {syncStatus.rateLimit.remaining} / {syncStatus.rateLimit.limit}
                </span>
              )}
            </div>
            {syncStatus.lastError && (
              <div className="pn-card p-2.5 flex items-start gap-2" style={{ borderColor: 'var(--pn-accent-soft)' }}>
                <AlertCircle className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
                <div className="text-[12px] text-oxblood-500 flex-1">{syncStatus.lastError}</div>
              </div>
            )}
            <div className="flex gap-2 flex-wrap">
              <button onClick={handleSyncNow}
                className="px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook text-[13px] font-display italic transition flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Sync now
              </button>
              <button onClick={() => setShowSyncSetup(true)}
                className="px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook text-[13px] font-display italic transition">
                Reconfigure
              </button>
              <button onClick={handleSyncDisconnect}
                className="px-3 py-2 text-ink-300 hover:text-ink text-[13px] font-display italic transition">
                Pause sync
              </button>
              <button onClick={handleSyncForget}
                className="px-3 py-2 text-ink-300 hover:text-oxblood-500 text-[13px] font-display italic transition">
                Forget token
              </button>
            </div>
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

      {/* === Access (passphrase gate) — only shown when the build is gated === */}
      {AUTH_ENABLED && (
        <section>
          <h2 className="font-display italic text-[18px] text-ink mb-2 flex items-center gap-2">
            <Lock className="w-4 h-4 text-oxblood-500" /> Access
          </h2>
          <p className="text-[12px] text-ink-500 italic mb-3">
            This build is passphrase-gated. Lock signs out of this device — your data
            stays put, you'll just need the passphrase to open the app again.
          </p>
          <button
            onClick={() => {
              if (confirm('Lock the app on this device? Your data stays — you just need to re-enter the passphrase.')) {
                lockNow();
              }
            }}
            className="px-3 py-1.5 text-[13px] font-display italic border border-oxblood-200 text-oxblood-500 hover:bg-oxblood-50 rounded-notebook transition flex items-center gap-1.5"
          >
            <Lock className="w-3 h-3" /> Lock this device
          </button>
        </section>
      )}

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

// Small status chip used by the Cloud sync section + Header indicator (later).
// Maps the sync engine state machine to a single-glance color + label.
function SyncStateChip({ status }) {
  if (!status) return null;
  const config = {
    idle:         { bg: 'bg-oxblood-500', text: 'text-paper',     label: 'synced' },
    pulling:      { bg: 'bg-oxblood-300', text: 'text-paper',     label: 'pulling…' },
    pushing:      { bg: 'bg-oxblood-300', text: 'text-paper',     label: 'pushing…' },
    offline:      { bg: 'bg-ink-200',     text: 'text-ink',       label: 'offline' },
    'rate-limit': { bg: 'bg-paper-400',   text: 'text-ink',       label: 'rate-limited' },
    error:        { bg: 'bg-paper-400',   text: 'text-oxblood-500', label: 'error' },
    disabled:     { bg: 'bg-paper-400',   text: 'text-ink-300',   label: 'off' },
  }[status.state] || { bg: 'bg-paper-400', text: 'text-ink', label: status.state };
  return (
    <span className={`px-2 py-0.5 rounded-notebook font-display italic text-[10px] flex-shrink-0 ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}

// Three-way storage mode picker. Switching is reversible and per-device — your
// data stays in localStorage either way; only what gets mirrored changes.
function StorageModePicker() {
  const [mode, setMode] = useState(() => getSyncMode());
  const choose = (next) => {
    setSyncMode(next);
    setMode(next);
    // Reload so the new mode picks up cleanly (re-init sync engines, gates).
    if (confirm(`Switched to ${next}. Reload now so it takes effect?`)) {
      window.location.reload();
    }
  };
  const opts = [
    { id: 'local-only', label: 'Local only',     hint: 'Everything stays in this browser. No sync. Default.' },
    { id: 'github',     label: 'GitHub sync',    hint: 'Mirror to a private GitHub repo of yours. No accounts.' },
    { id: 'cloud',      label: 'Cloud account',  hint: 'Sign in to the ADHD OS backend. Zero-config sync across devices.' },
  ];
  return (
    <div className="space-y-2">
      {opts.map((o) => (
        <label key={o.id} className={`flex items-start gap-3 p-3 rounded-notebook border cursor-pointer transition ${mode === o.id ? 'border-oxblood-300 bg-oxblood-50/40' : 'border-paper-400 hover:border-ink-300'}`}>
          <input
            type="radio"
            name="sync-mode"
            value={o.id}
            checked={mode === o.id}
            onChange={() => choose(o.id)}
            className="mt-1 accent-oxblood-500"
          />
          <div>
            <div className="font-display italic text-[15px] text-ink">{o.label}</div>
            <div className="text-[12px] text-ink-500 italic">{o.hint}</div>
          </div>
        </label>
      ))}
    </div>
  );
}

// Cloud account section — only renders when sync mode is 'cloud'. Shows
// signed-in identity, sign-out, change of backend URL, data export, account
// deletion (GDPR).
function CloudAccountSection() {
  const [mode] = useState(() => getSyncMode());
  const [user, setUser] = useState(null);
  const [apiUrl, setApiUrlState] = useState(() => getCloudApiUrl());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  useEffect(() => {
    if (mode !== 'cloud') return;
    cloudSync.whoAmI().then((u) => setUser(u)).catch(() => setUser(null));
  }, [mode]);

  if (mode !== 'cloud') return null;

  const onExport = async () => {
    setBusy(true);
    setNote(null);
    try {
      const dump = await cloudSync.exportAll();
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `adhd-os-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNote('Exported.');
    } catch (e) {
      setNote(`Export failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!confirm('Permanently delete your account and all server-side data? This cannot be undone. Your localStorage cache stays — clear browser data to wipe it too.')) return;
    setBusy(true);
    try {
      await cloudSync.deleteAccount();
      await signOutCloud(); // also reloads
    } catch (e) {
      setNote(`Delete failed: ${e.message}`);
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="flex items-center gap-2 mb-1">
        <Cloud className="w-4 h-4 text-oxblood-500" />
        <h2 className="font-display italic text-[22px] text-ink">Cloud account</h2>
      </div>
      <p className="text-[12px] text-ink-500 mb-3 italic">
        Signed in to the ADHD OS backend. Data syncs automatically. You can export everything as JSON or delete your account at any time.
      </p>

      {user ? (
        <div className="pn-card p-4 space-y-3">
          <div className="text-[13px]">
            <div className="font-display italic text-ink-300 text-[11px] uppercase tracking-[.18em] mb-0.5">signed in as</div>
            <div className="font-mono text-ink">{user.email}</div>
            {user.name && <div className="text-[12px] italic text-ink-500">{user.name}</div>}
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-paper-300/60">
            <button
              onClick={signOutCloud}
              className="px-3 py-1.5 text-[13px] font-display italic border border-paper-400 hover:border-ink rounded-notebook transition"
            >Sign out</button>
            <button
              onClick={onExport}
              disabled={busy}
              className="px-3 py-1.5 text-[13px] font-display italic border border-paper-400 hover:border-ink rounded-notebook transition flex items-center gap-1.5"
            ><ArrowDown className="w-3 h-3" /> Export my data</button>
            <button
              onClick={onDelete}
              disabled={busy}
              className="px-3 py-1.5 text-[13px] font-display italic text-oxblood-500 border border-oxblood-200 hover:bg-oxblood-50 rounded-notebook transition"
            >Delete account</button>
          </div>
          {note && <div role="status" className="text-[12px] italic text-ink-500">{note}</div>}
        </div>
      ) : (
        <div className="pn-card p-4 space-y-2">
          <p className="text-[12px] italic text-ink-500">Not signed in. Reload the app to see the sign-in screen.</p>
        </div>
      )}

      <div className="mt-3">
        <label className="block text-[11px] uppercase tracking-[.18em] text-ink-300 mb-1">Backend URL</label>
        <input
          type="url"
          value={apiUrl}
          onChange={(e) => {
            setApiUrlState(e.target.value);
            // Save eagerly on every keystroke so mobile users don't lose it
            // when blur never fires (tap → button before the field blurs).
            setCloudApiUrl(e.target.value);
          }}
          placeholder="https://api.adhd-os.example.com"
          className="w-full px-3 py-1.5 text-[13px] font-mono bg-transparent border border-paper-400 rounded-notebook outline-none focus:border-oxblood-500"
        />
        <p className="text-[11px] italic text-ink-300 mt-1">
          Where the ADHD OS backend lives. Set per device.
        </p>
      </div>
    </section>
  );
}

