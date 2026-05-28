import { useEffect, useState } from 'react';
import { getSyncMode } from '../lib/syncMode';
import * as cloud from '../lib/cloudSync';
import SignInScreen from './SignInScreen';

// AuthGate picks the right gate based on the sync mode:
//   'cloud'      → real sign-up / sign-in (BetterAuth via cloudSync)
//   'github'     → no gate; sync engine uses the user's PAT, app is public-shape
//   'local-only' → no gate (or passphrase gate if VITE_AUTH_HASH is set)
//
// The legacy passphrase gate (VITE_AUTH_HASH baked at build time) is kept as
// a soft option for local-only / GitHub modes — it stops casual visitors when
// the URL is public. Cloud mode does proper auth and overrides it.

const UNLOCK_KEY = 'adhd-os:auth:unlocked';
const PASSWORD_HASH = (import.meta.env.VITE_AUTH_HASH || '').toLowerCase();

export const AUTH_ENABLED = !!PASSWORD_HASH;

async function sha256(s) {
  const buf = new TextEncoder().encode(s);
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function lockNow() {
  try { localStorage.removeItem(UNLOCK_KEY); } catch {}
  window.location.reload();
}

export async function signOutCloud() {
  try { await cloud.signOut(); } catch {}
  window.location.reload();
}

export default function AuthGate({ children }) {
  const mode = getSyncMode();

  // === Cloud mode: real sign-in required ===
  if (mode === 'cloud') {
    return <CloudGate>{children}</CloudGate>;
  }

  // === Local-only / GitHub mode with passphrase gate baked in ===
  if (PASSWORD_HASH) {
    return <PassphraseGate>{children}</PassphraseGate>;
  }

  // === No gate ===
  return children;
}

function CloudGate({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    cloud.whoAmI()
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="font-display italic text-ink-300 text-lg">Checking in…</div>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen onSignedIn={(u) => setUser(u)} />;
  }

  return children;
}

function PassphraseGate({ children }) {
  const initiallyUnlocked = (() => {
    try { return localStorage.getItem(UNLOCK_KEY) === 'true'; } catch { return false; }
  })();

  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (unlocked) return children;

  const submit = async (e) => {
    e.preventDefault();
    if (checking) return;
    setError(false);
    setChecking(true);
    try {
      const h = await sha256(input);
      if (h === PASSWORD_HASH) {
        try { localStorage.setItem(UNLOCK_KEY, 'true'); } catch {}
        setUnlocked(true);
      } else {
        setError(true);
        setInput('');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-ink">
      <form
        onSubmit={submit}
        className="pn-card px-8 py-10 w-full max-w-sm text-center"
        aria-label="Sign in to ADHD OS"
      >
        <div className="eyebrow mb-2">enter</div>
        <h1 className="font-display italic text-3xl font-semibold text-ink mb-1">ADHD OS</h1>
        <p className="font-body italic text-[12px] text-ink-300 mb-7">a notebook for your day</p>
        <input
          type="password"
          value={input}
          onChange={(e) => { setInput(e.target.value); if (error) setError(false); }}
          autoFocus
          autoComplete="current-password"
          placeholder="passphrase"
          className="w-full bg-transparent outline-none py-2 text-center text-ink font-body placeholder:italic placeholder:text-ink-300"
          style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
          aria-invalid={error}
        />
        {error && (
          <div role="alert" className="mt-3 font-body italic text-[12px] text-oxblood-500">
            not quite — try again
          </div>
        )}
        <button
          type="submit"
          disabled={checking || !input}
          className="mt-7 w-full font-body text-[14px] text-paper bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-ink-300 disabled:cursor-not-allowed px-3 py-2 rounded-notebook transition"
        >
          {checking ? 'checking…' : 'Open'}
        </button>
        <div className="mt-8 font-body italic text-[11px] text-ink-300">
          — stay kind to future-you
        </div>
      </form>
    </div>
  );
}
