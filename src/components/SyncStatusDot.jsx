import { useEffect, useState } from 'react';
import { Cloud, CloudOff, AlertCircle, RefreshCw, Check } from 'lucide-react';
import * as syncEngine from '../lib/syncEngine';

// Small at-a-glance sync indicator for the header.
//
//   idle           → tiny solid oxblood dot, no pulse
//   pulling/pushing → blue pulsing dot
//   offline        → grey dot
//   error          → oxblood "!" icon
//   disabled       → hidden entirely (don't add noise when sync is off)
//
// Click → tiny popover with last-synced time, dirty count, and "Sync now".
export default function SyncStatusDot({ setTab }) {
  const [status, setStatus] = useState(() => syncEngine.getStatus());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    return syncEngine.subscribe(setStatus);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!e.target.closest?.('[data-sync-popover]')) setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  // Don't render anything when sync is fully off — visual quiet for users
  // who haven't set it up yet.
  if (status.state === 'disabled') return null;

  let dot;
  let label;
  switch (status.state) {
    case 'pulling':
    case 'pushing':
      dot = <span className="block w-2 h-2 rounded-full bg-sky-500 animate-pulse" />;
      label = status.state === 'pulling' ? 'pulling' : 'pushing';
      break;
    case 'offline':
      dot = <span className="block w-2 h-2 rounded-full bg-ink-300" />;
      label = 'offline';
      break;
    case 'rate-limit':
    case 'error':
      dot = <AlertCircle className="w-3 h-3 text-oxblood-500" />;
      label = status.state === 'rate-limit' ? 'rate-limited' : 'error';
      break;
    case 'idle':
    default:
      dot = <span className="block w-2 h-2 rounded-full bg-oxblood-500" />;
      label = 'synced';
      break;
  }

  const lastSync = status.lastSyncedAt
    ? `${secondsAgo(status.lastSyncedAt)} ago`
    : 'never';

  const handleSyncNow = async () => {
    try { await syncEngine.syncNow(); await syncEngine.pullAll(); } catch {}
  };

  return (
    <div className="relative" data-sync-popover>
      <button
        onClick={() => setOpen((v) => !v)}
        title={`Sync · ${label}`}
        className="inline-flex items-center justify-center w-6 h-6 hover:bg-paper-200/60 rounded transition"
      >
        {dot}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-30 pn-card p-3 w-56"
          style={{ background: 'var(--pn-paper-50, #fdfaf2)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Cloud className="w-3.5 h-3.5 text-oxblood-500" />
            <span className="font-display italic text-[13px] text-ink">Cloud sync · {label}</span>
          </div>
          <div className="font-mono text-[10px] text-ink-300 space-y-0.5">
            <div>last sync: {lastSync}</div>
            {status.dirtyKeys?.size > 0 && (
              <div className="text-oxblood-500">{status.dirtyKeys.size} pending</div>
            )}
            {status.rateLimit?.remaining != null && (
              <div>api: {status.rateLimit.remaining}/{status.rateLimit.limit}</div>
            )}
          </div>
          {status.lastError && (
            <div className="mt-2 text-[10px] italic text-oxblood-500">{status.lastError}</div>
          )}
          <div className="mt-2 pt-2 border-t border-paper-300/60 flex gap-2">
            <button
              onClick={() => { handleSyncNow(); setOpen(false); }}
              className="flex-1 text-[11px] font-display italic text-oxblood-500 hover:text-oxblood-600 flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Sync now
            </button>
            {setTab && (
              <button
                onClick={() => { setTab('settings'); setOpen(false); }}
                className="text-[11px] font-display italic text-ink-300 hover:text-ink"
              >
                Settings
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function secondsAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
