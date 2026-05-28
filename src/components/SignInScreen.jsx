import { useEffect, useState } from 'react';
import * as cloud from '../lib/cloudSync';
import { getCloudApiUrl, setCloudApiUrl } from '../lib/syncMode';

// Sign-up + sign-in + password-reset, single screen, three modes via a small
// toggle. Calls the cloud sync engine (which wraps BetterAuth's /auth/* endpoints).
//
// Renders when:
//   - sync mode is 'cloud' AND
//   - the user is not signed in yet
//
// Once signed in, AuthGate unmounts this and mounts <App />.

const MODES = {
  signin:  { title: 'Welcome back',          submit: 'Open',          alt: 'New here? Create an account.' },
  signup:  { title: 'Create your account',   submit: 'Create',        alt: 'Already have one? Sign in.' },
  forgot:  { title: 'Reset your passphrase', submit: 'Send reset email', alt: 'Remembered it? Sign in.' },
};

export default function SignInScreen({ onSignedIn }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  // First-run: if the user hasn't configured an API URL, show a small inline
  // field for it. Falls back to VITE_CLOUD_API_URL from the build env.
  const [apiUrl, setApiUrlState] = useState(() => getCloudApiUrl());

  // If api url isn't set, prompt for it before sign-in works.
  const needsApiUrl = !apiUrl;

  useEffect(() => {
    // Probe in case the user is already signed in (cookie still valid).
    cloud.whoAmI().then((u) => { if (u) onSignedIn(u); }).catch(() => {});
  }, [onSignedIn]);

  const t = MODES[mode];

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const r = await cloud.signUp({ email, password, name: name || null });
        onSignedIn(r?.user);
      } else if (mode === 'signin') {
        const r = await cloud.signIn({ email, password });
        onSignedIn(r?.user);
      } else if (mode === 'forgot') {
        await cloud.forgetPassword({ email });
        setNote('Check your inbox for a reset link.');
      }
    } catch (e) {
      setError(e?.body?.error || e.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-ink">
      <form
        onSubmit={submit}
        className="pn-card px-8 py-10 w-full max-w-sm text-center"
        aria-label={t.title}
      >
        <div className="eyebrow mb-2">{mode === 'signup' ? 'enter' : mode === 'forgot' ? 'reset' : 'welcome'}</div>
        <h1 className="font-display italic text-3xl font-semibold text-ink mb-1">ADHD OS</h1>
        <p className="font-body italic text-[12px] text-ink-300 mb-6">{t.title}</p>

        {needsApiUrl && (
          <div className="mb-4">
            <label className="block text-left text-[11px] uppercase tracking-[.18em] text-ink-300 mb-1">
              Backend URL
            </label>
            <input
              type="url"
              placeholder="https://api.adhd-os.example.com"
              value={apiUrl}
              onChange={(e) => setApiUrlState(e.target.value)}
              onBlur={() => apiUrl && setCloudApiUrl(apiUrl)}
              required
              className="w-full bg-transparent outline-none py-2 text-ink font-body text-[14px]"
              style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
            />
            <p className="text-[11px] italic text-ink-300 mt-1">
              Where this app's backend lives. Asked once per device.
            </p>
          </div>
        )}

        {mode === 'signup' && (
          <input
            type="text"
            placeholder="name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent outline-none py-2 text-center text-ink font-body placeholder:italic placeholder:text-ink-300 mb-3"
            style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
          />
        )}

        <input
          type="email"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
          autoComplete="email"
          className="w-full bg-transparent outline-none py-2 text-center text-ink font-body placeholder:italic placeholder:text-ink-300 mb-3"
          style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
        />

        {mode !== 'forgot' && (
          <input
            type="password"
            placeholder="passphrase"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            className="w-full bg-transparent outline-none py-2 text-center text-ink font-body placeholder:italic placeholder:text-ink-300"
            style={{ borderBottom: '1px dashed var(--pn-hairline)' }}
          />
        )}

        {error && (
          <div role="alert" className="mt-3 font-body italic text-[12px] text-oxblood-500">
            {error}
          </div>
        )}
        {note && (
          <div role="status" className="mt-3 font-body italic text-[12px] text-ink-500">
            {note}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-7 w-full font-body text-[14px] text-paper bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-ink-300 disabled:cursor-not-allowed px-3 py-2 rounded-notebook transition"
        >
          {busy ? '…' : t.submit}
        </button>

        <div className="mt-5 flex items-center justify-between text-[12px] font-display italic">
          <button
            type="button"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            className="text-ink-400 hover:text-oxblood-500 transition"
          >
            {t.alt}
          </button>
          {mode !== 'forgot' && (
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="text-ink-300 hover:text-oxblood-500 transition"
            >
              Forgot it?
            </button>
          )}
        </div>

        <div className="mt-7 font-body italic text-[11px] text-ink-300">
          — stay kind to future-you
        </div>
      </form>
    </div>
  );
}
