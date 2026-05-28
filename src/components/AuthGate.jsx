import { useState } from 'react';

// Client-side passphrase gate. Hashes the typed input with SHA-256 (Web Crypto,
// built into every modern browser) and compares against a hash baked at build
// time. Once unlocked, a flag in localStorage keeps the user in until they sign
// out — there's no session expiry.
//
// IMPORTANT (read the docs/DEPLOY.md "Auth" section): this is a soft gate, not
// real security. The hash is in the deployed bundle; a determined attacker with
// DevTools can patch it out. Use it to stop random visitors from poking around.
// The app's actual data lives in your private GitHub sync repo, untouched by a
// bundle bypass.
//
// Set up: build with VITE_AUTH_HASH=<sha256-of-your-passphrase>. Leave it
// unset (local dev / no protection) to bypass the gate entirely.

const UNLOCK_KEY = 'adhd-os:auth:unlocked';
const PASSWORD_HASH = (import.meta.env.VITE_AUTH_HASH || '').toLowerCase();

// True when this build is gated. Lets the Lock button hide itself on dev/no-auth builds.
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
  // Hard reload so the React tree unmounts cleanly and AuthGate re-renders.
  window.location.reload();
}

export default function AuthGate({ children }) {
  // No hash configured → no gate. Local dev "just works" without env setup.
  if (!PASSWORD_HASH) return children;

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
          aria-describedby={error ? 'auth-err' : undefined}
        />
        {error && (
          <div id="auth-err" role="alert" className="mt-3 font-body italic text-[12px] text-oxblood-500">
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
