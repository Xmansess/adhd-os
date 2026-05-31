import { useState } from 'react';
import { HardDrive, Cloud, FolderGit2 } from 'lucide-react';
import {
  setSyncMode,
  hasChosenMode,
  markModeChosen,
  isExistingUser,
  isRepickRequested,
  clearRepick,
} from '../lib/syncMode';
import * as fs from '../lib/fileStorage';
import SyncSetupView from '../views/SyncSetupView';

// First-run storage picker.
//
// Mounts ABOVE AuthGate (see main.jsx). On a device that has never explicitly
// chosen a storage mode, it shows a calm three-way choice — Local, Cloud,
// GitHub — and routes into the setup flow that already exists for each. The
// mode is persisted only on successful completion, so abandoning a sub-flow
// leaves the picker in place rather than half-committing.
//
// Existing users (any prior ADHD OS data / mode / token on this device) skip
// the picker entirely so their data is never disrupted.
//
// Pocket Notebook voice: gentle, no shame, no red, no em dashes.

export default function FirstRunStorageGate({ children }) {
  // Decide once, at mount. If the user has already chosen, or they're an
  // existing user from before this feature shipped, fall straight through to
  // the app. markModeChosen() in the initializer is a harmless idempotent
  // write (safe under StrictMode double-invoke).
  const [decided, setDecided] = useState(() => {
    // An explicit "use a different storage mode" request always wins, even for
    // an existing device that would otherwise be auto-skipped below.
    if (isRepickRequested()) return false;
    if (hasChosenMode()) return true;
    if (isExistingUser()) {
      markModeChosen();
      return true;
    }
    return false;
  });
  const [view, setView] = useState('picker'); // 'picker' | 'github'

  if (decided) return children;

  const commit = (mode) => {
    setSyncMode(mode);
    markModeChosen();
    clearRepick();
    setDecided(true);
  };

  // Cloud: just record the choice. AuthGate's CloudGate then renders the
  // sign-in screen. We deliberately do NOT mount a sign-in screen here, to
  // avoid double-handling and a back-button limbo.
  const chooseCloud = () => commit('cloud');

  // Local: on Chromium, open the folder picker. The picker call MUST be the
  // first awaited statement so the click's user-activation is still live
  // (otherwise Chrome throws SecurityError). On any failure (denied, cancelled)
  // we fall back to browser-only local storage with no shame. On browsers
  // without the File System Access API there is no folder step at all.
  const chooseLocal = async () => {
    if (fs.isSupported()) {
      try {
        await fs.connectFolder();            // first await — keeps the gesture
        await fs.syncAllFromLocalStorage();  // seed the folder with anything local
      } catch {
        // No folder selected or permission denied — keep data in this browser.
      }
    }
    commit('local-only');
  };

  if (view === 'github') {
    return (
      <div className="min-h-screen flex items-start justify-center p-6 pt-16">
        <SyncSetupView
          localValues={new Map()}
          onComplete={() => commit('github')}
          onCancel={() => setView('picker')}
        />
      </div>
    );
  }

  const localSupported = fs.isSupported();

  return (
    <div className="min-h-screen flex items-start justify-center p-6 pt-16">
      <div className="space-y-5 max-w-xl w-full">
        <header>
          <div className="eyebrow">where should your stuff live?</div>
          <h1 className="font-display italic text-[28px] text-ink leading-tight">
            Let's set up ADHD OS
          </h1>
          <p className="text-[13px] italic text-ink-500 mt-2">
            Pick where your data is kept. There is no wrong answer, and you can
            change it later in Settings.
          </p>
        </header>

        <div className="space-y-3">
          <button
            onClick={chooseLocal}
            className="w-full pn-card p-4 text-left hover:border-oxblood-500 transition"
          >
            <div className="flex items-center gap-2 mb-1">
              <HardDrive className="w-4 h-4 text-oxblood-500" />
              <div className="font-display italic text-[16px] text-ink">On this device</div>
            </div>
            <div className="text-[12px] text-ink-500 italic">
              {localSupported
                ? 'Stays here. Fastest, works offline, nothing leaves your machine. Pick a folder to keep a durable copy.'
                : 'Kept safely in this browser. Fastest, works offline, nothing leaves your machine.'}
            </div>
          </button>

          <button
            onClick={chooseCloud}
            className="w-full pn-card p-4 text-left hover:border-oxblood-500 transition"
          >
            <div className="flex items-center gap-2 mb-1">
              <Cloud className="w-4 h-4 text-oxblood-500" />
              <div className="font-display italic text-[16px] text-ink">Cloud account</div>
            </div>
            <div className="text-[12px] text-ink-500 italic">
              Sign in once. Your stuff follows you to any device.
            </div>
          </button>

          <button
            onClick={() => setView('github')}
            className="w-full pn-card p-4 text-left hover:border-oxblood-500 transition"
          >
            <div className="flex items-center gap-2 mb-1">
              <FolderGit2 className="w-4 h-4 text-oxblood-500" />
              <div className="font-display italic text-[16px] text-ink">Your own GitHub</div>
            </div>
            <div className="text-[12px] text-ink-500 italic">
              Keep data in a private repo you control. A bit more setup.
            </div>
          </button>
        </div>

        <p className="text-[11px] italic text-ink-300 pt-1">
          You can change this later in Settings.
        </p>
      </div>
    </div>
  );
}
