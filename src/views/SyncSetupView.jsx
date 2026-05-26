import { useState } from 'react';
import {
  Cloud, CloudOff, Eye, EyeOff, Check, X, AlertCircle, ArrowDown, ArrowUp, Loader, ExternalLink,
} from 'lucide-react';
import {
  testConnection, setPat, setRepo, setBranch,
} from '../lib/githubSync';
import { setEnabled, pullAll, pushAll } from '../lib/syncEngine';
import { KEYS } from '../lib/storage';

// First-run sync setup flow + reusable "connect" flow accessible from Settings.
//
// Three phases:
//   1. Form    — paste PAT, owner/name, branch → "Test connection"
//   2. Decide  — connection works, but does the repo already have data?
//                  → empty:   "Push my local data to the cloud"
//                  → has data: choose "Pull from cloud (replace local)" OR
//                              "Push local (overwrite cloud)"
//   3. Done    — sync is on. Show what happens next.
//
// Props:
//   localValues  — Map<key, value> of everything App.jsx currently has in
//                   memory (used by "Push my local data").
//   onComplete   — called after sync is configured + initial sync done.
//   onCancel     — back to where the user came from (Settings or first-run).
export default function SyncSetupView({ localValues, onComplete, onCancel }) {
  const [phase, setPhase] = useState('form'); // 'form' | 'decide' | 'syncing' | 'done'
  const [pat, setPatField] = useState('');
  const [showPat, setShowPat] = useState(false);
  const [repo, setRepoField] = useState('');
  const [branch, setBranchField] = useState('main');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  // After connection ok: did the repo already have data?
  const [remoteHasData, setRemoteHasData] = useState(false);
  const [busy, setBusy] = useState(null); // 'pulling' | 'pushing' | null
  const [error, setError] = useState(null);

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    const r = await testConnection({ pat, repo, branch });
    setTesting(false);
    setTestResult(r);
    if (r.ok) {
      // Probe the repo for any existing data file.
      // Quick check: look for tasks.json. If 200 → has data. If 404 → empty.
      try {
        const url = `https://api.github.com/repos/${repo}/contents/tasks.json?ref=${branch}`;
        const res = await fetch(url, {
          headers: { 'Authorization': `Bearer ${pat}`, 'Accept': 'application/vnd.github+json' },
        });
        setRemoteHasData(res.status === 200);
      } catch { setRemoteHasData(false); }
      setPhase('decide');
    }
  };

  const enableAndPull = async () => {
    setBusy('pulling');
    setError(null);
    try {
      setPat(pat); setRepo(repo); setBranch(branch);
      setEnabled(true);
      await pullAll({
        onKeyLoaded: (key, value) => {
          if (value == null) return;
          try { window.localStorage.setItem(key, JSON.stringify(value)); } catch {}
        },
      });
      setPhase('done');
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(null);
    }
  };

  const enableAndPush = async () => {
    setBusy('pushing');
    setError(null);
    try {
      setPat(pat); setRepo(repo); setBranch(branch);
      setEnabled(true);
      const valuesMap = new Map();
      for (const key of Object.values(KEYS)) {
        const v = localValues?.get?.(key);
        if (v !== undefined) valuesMap.set(key, v);
      }
      await pushAll(valuesMap);
      setPhase('done');
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(null);
    }
  };

  // === DONE ===
  if (phase === 'done') {
    return (
      <div className="space-y-5 max-w-xl">
        <header>
          <div className="eyebrow flex items-center gap-1.5"><Check className="w-3 h-3" /> cloud sync on</div>
          <h1 className="font-display italic text-[28px] text-ink leading-tight">You're synced</h1>
        </header>
        <div className="pn-card p-4 space-y-2 text-[13px]">
          <p className="text-ink">Your ADHD OS data is now mirrored to <span className="font-mono not-italic text-[12px]">{repo}</span> on every save.</p>
          <p className="text-ink-500 italic">
            On any other device — phone, second laptop — open this URL, go to Settings → Cloud sync, paste the same token, hit "Sync", and your data shows up.
          </p>
        </div>
        <button onClick={onComplete}
          className="w-full px-3 py-3 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[15px]">
          Go to the app
        </button>
      </div>
    );
  }

  // === DECIDE (after connection test passes) ===
  if (phase === 'decide') {
    return (
      <div className="space-y-5 max-w-xl">
        <header>
          <div className="eyebrow flex items-center gap-1.5"><Check className="w-3 h-3 text-oxblood-500" /> connected to {repo}</div>
          <h1 className="font-display italic text-[28px] text-ink leading-tight">
            {remoteHasData ? 'Repo already has data' : 'Your repo is empty'}
          </h1>
        </header>

        {error && (
          <div className="pn-card p-3 flex items-start gap-2" style={{ borderColor: 'var(--pn-accent-soft)' }}>
            <X className="w-3.5 h-3.5 text-oxblood-500 mt-0.5 flex-shrink-0" />
            <div className="text-[12px] text-oxblood-500 flex-1">{error}</div>
          </div>
        )}

        {remoteHasData ? (
          <div className="space-y-3">
            <p className="text-[13px] italic text-ink-500">
              There's already data in the cloud (from another device or a previous setup). What should happen?
            </p>
            <button
              onClick={enableAndPull}
              disabled={busy}
              className="w-full pn-card p-4 text-left hover:border-oxblood-500 transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-1">
                <ArrowDown className="w-4 h-4 text-oxblood-500" />
                <div className="font-display italic text-[15px] text-ink">Pull from cloud (recommended)</div>
              </div>
              <div className="text-[12px] text-ink-500">
                Replace this device's data with what's in the cloud. Use when setting up on a new device.
                {busy === 'pulling' && <span className="ml-2 font-mono text-oxblood-500">pulling…</span>}
              </div>
            </button>
            <button
              onClick={enableAndPush}
              disabled={busy}
              className="w-full pn-card p-4 text-left hover:border-oxblood-500 transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-1">
                <ArrowUp className="w-4 h-4 text-oxblood-400" />
                <div className="font-display italic text-[15px] text-ink">Overwrite cloud with this device</div>
              </div>
              <div className="text-[12px] text-ink-500">
                Replace what's in the cloud with this device's data. Use when this device has the latest. Irreversible.
                {busy === 'pushing' && <span className="ml-2 font-mono text-oxblood-500">pushing…</span>}
              </div>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] italic text-ink-500">
              Your repo is empty. Let's seed it with your current device data so other devices can pull it later.
            </p>
            <button
              onClick={enableAndPush}
              disabled={busy}
              className="w-full px-3 py-3 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[15px] flex items-center justify-center gap-2"
            >
              {busy === 'pushing' ? <><Loader className="w-4 h-4 animate-spin" /> Pushing…</> : <><ArrowUp className="w-4 h-4" /> Push my local data to the cloud</>}
            </button>
          </div>
        )}
        <button onClick={() => setPhase('form')} className="text-[12px] font-display italic text-ink-300 hover:text-ink">← back</button>
      </div>
    );
  }

  // === FORM ===
  return (
    <div className="space-y-5 max-w-xl">
      <header>
        <div className="eyebrow flex items-center gap-1.5"><Cloud className="w-3 h-3" /> cloud sync setup</div>
        <h1 className="font-display italic text-[28px] text-ink leading-tight">Sync across devices</h1>
        <p className="text-[13px] italic text-ink-500 mt-2">
          Your ADHD OS data lives in a private GitHub repo of your own. Each device pulls + pushes JSON files on every save. No server, no third-party database — just you and your repo.
        </p>
      </header>

      <div className="pn-card p-4 space-y-3">
        <div>
          <label className="eyebrow flex items-center gap-1 mb-1.5">Personal access token</label>
          <div className="flex gap-2">
            <input
              type={showPat ? 'text' : 'password'}
              value={pat}
              onChange={(e) => setPatField(e.target.value)}
              placeholder="github_pat_..."
              className="flex-1 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[12px] font-mono"
            />
            <button
              onClick={() => setShowPat(!showPat)}
              className="px-2 text-ink-300 hover:text-ink"
              title={showPat ? 'Hide' : 'Show'}
            >
              {showPat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] italic text-ink-300">
            Create a fine-grained PAT at{' '}
            <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer" className="text-oxblood-500 hover:text-oxblood-600 inline-flex items-center gap-0.5">
              github.com/settings/personal-access-tokens <ExternalLink className="w-2.5 h-2.5" />
            </a>
            . Scope: Contents read+write on just the data repo.
          </p>
        </div>

        <div>
          <label className="eyebrow flex items-center gap-1 mb-1.5">Data repo</label>
          <input
            type="text"
            value={repo}
            onChange={(e) => setRepoField(e.target.value)}
            placeholder="Xmansess/adhd-os-data"
            className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[13px] font-mono"
          />
          <p className="mt-1.5 text-[11px] italic text-ink-300">
            Format: <span className="font-mono">owner/name</span>. Must be private. Create it empty (no README) at{' '}
            <a href="https://github.com/new" target="_blank" rel="noopener noreferrer" className="text-oxblood-500 hover:text-oxblood-600 inline-flex items-center gap-0.5">
              github.com/new <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </p>
        </div>

        <div>
          <label className="eyebrow flex items-center gap-1 mb-1.5">Branch (advanced)</label>
          <input
            type="text"
            value={branch}
            onChange={(e) => setBranchField(e.target.value)}
            placeholder="main"
            className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 text-[12px] font-mono"
          />
        </div>
      </div>

      {testResult && (
        <div className="pn-card p-3 flex items-start gap-2" style={{ borderColor: testResult.ok ? 'var(--pn-accent-soft)' : 'var(--pn-accent)' }}>
          {testResult.ok
            ? <Check className="w-4 h-4 text-oxblood-500 mt-0.5 flex-shrink-0" />
            : <AlertCircle className="w-4 h-4 text-oxblood-500 mt-0.5 flex-shrink-0" />}
          <div className="text-[12px] text-ink-500 flex-1">{testResult.message}</div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={runTest}
          disabled={!pat || !repo || testing}
          className="flex-1 px-3 py-2.5 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[14px] flex items-center justify-center gap-2"
        >
          {testing ? <><Loader className="w-4 h-4 animate-spin" /> Testing…</> : 'Test connection'}
        </button>
        {onCancel && (
          <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
        )}
      </div>

      <div className="pt-3 border-t border-paper-300/60 text-[11px] italic text-ink-300 space-y-1">
        <div><strong className="not-italic font-medium text-ink">Why GitHub?</strong> Free, private, versioned. Every save is a commit you could revert.</div>
        <div><strong className="not-italic font-medium text-ink">Security:</strong> The token is stored in this browser only. It only has access to the one repo you point it at. Revoke any time at GitHub.</div>
        <div><strong className="not-italic font-medium text-ink">Skip for now?</strong> If you want to keep data on this device only, hit Cancel. You can enable sync later from Settings.</div>
      </div>
    </div>
  );
}
