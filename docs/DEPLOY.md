# Deploy guide — private Cloudflare Pages + GitHub sync

ADHD OS is a static PWA. The recommended setup is **Cloudflare Pages** (free
auto-deploy from this repo) gated by **Cloudflare Access** (free, email-locked
to you), plus the built-in **GitHub-backed sync** so your data follows you across
devices.

End result: install the app on your phone and laptop, both see the same data,
neither needs the other to be on, only you can open the URL, $0/month.

---

## A. Cloudflare Pages (host the app)

1. Sign in at https://dash.cloudflare.com (free account is fine).
2. **Workers & Pages → Create → Pages → Connect to Git** → authorize GitHub →
   pick the `adhd-os` repo.
3. Build settings:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - Production branch: `master` (or whatever you keep stable on)
4. Click **Save and Deploy**. Wait ~1 minute. You get a URL like
   `https://adhd-os.pages.dev` (or `https://<random>.adhd-os.pages.dev` for previews).
5. Every push to `master` auto-builds and redeploys. Devices auto-update on
   next open via the service worker (`registerType: 'autoUpdate'` in
   `vite.config.js`) — no app store, no manual update.

`public/_redirects` and `public/_headers` already configure SPA routing and the
same security headers as `vercel.json`.

## B. Cloudflare Access (lock the URL to you)

1. Cloudflare dashboard → **Zero Trust** (left sidebar; free plan, "free" team
   name on first visit).
2. **Access → Applications → Add an application → Self-hosted.**
3. Settings:
   - **Application name:** `ADHD OS`
   - **Session duration:** 1 month (or whatever — you re-auth this often)
   - **Application domain:** the Pages domain from step A4 (e.g.
     `adhd-os.pages.dev`)
4. **Add policy:**
   - **Policy name:** `Only me`
   - **Action:** `Allow`
   - **Include → Emails → Add → your-email@example.com`
   - Optional: also Include → `Login Methods → One-time PIN` (so you get a code
     by email even on a fresh browser).
5. Save.

Now anyone who opens `https://adhd-os.pages.dev` is bounced to a login page;
only your email gets through. A new device/browser asks once per session.

## B-bis. Passphrase gate (`AuthGate`)

The app ships with a soft client-side gate (`src/components/AuthGate.jsx`). When
the build sets `VITE_AUTH_HASH`, the app shows a passphrase screen before
mounting. Once entered, a localStorage flag (`adhd-os:auth:unlocked`) keeps you
in until you tap **Settings → Access → Lock this device**.

**Honest limits:** the hash is in the deployed bundle. A motivated attacker can
patch it out with DevTools. This stops random visitors, not nation states. The
app's actual data lives in your private GitHub sync repo, so even a bundle
bypass shows an empty app. Pair this with Cloudflare Access if you want real
auth on top.

### Set the passphrase (one-time)

1. Pick a passphrase. Long words you'll remember beat short symbol-soup.
2. Generate its SHA-256 hash. Open any browser DevTools console and paste:
   ```js
   (async () => {
     const p = prompt('passphrase');
     const buf = new TextEncoder().encode(p);
     const h = await crypto.subtle.digest('SHA-256', buf);
     copy(Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2,'0')).join(''));
     console.log('hash copied to clipboard');
   })();
   ```
   The 64-character hex hash is now on your clipboard.
3. **Cloudflare Pages → your project → Settings → Environment variables →
   Add variable**:
   - Variable name: `VITE_AUTH_HASH`
   - Value: paste the hash
   - Environment: **Production** (and Preview if you want previews gated too)
4. **Deployments → click ⋯ on the latest → Retry deployment** (or push any
   commit) so the new bundle is built with the env var baked in.
5. Open the URL on a fresh browser/incognito → you'll see the passphrase screen.

To **change** the passphrase: regenerate the hash, update the env var, redeploy.
To **disable** the gate entirely: delete the `VITE_AUTH_HASH` env var, redeploy.

## C. GitHub-backed data sync (already built into the app)

The app's storage layer mirrors every change to JSON files in a private GitHub
repo of yours, debounced and conflict-tolerant. See `src/lib/syncEngine.js`
and `src/lib/githubSync.js`.

1. Create a **new private GitHub repo** for your data — e.g. `adhd-os-data`.
   Empty repo is fine. (Do NOT use the app's source repo; that would be a
   circular mess.)
2. Generate a **fine-grained Personal Access Token**:
   - GitHub → Settings → Developer settings → Personal access tokens →
     Fine-grained tokens → Generate new token.
   - **Repository access:** Only select repositories → `adhd-os-data`.
   - **Repository permissions:** Contents = **Read and write**.
   - Expiration: 1 year is reasonable.
   - Copy the token (`github_pat_...`). It's shown once.
3. Open the deployed app (Cloudflare URL). Sign in with Access.
4. Sidebar → **Settings → Storage / Sync** → paste:
   - **Repo:** `your-username/adhd-os-data`
   - **PAT:** the token from step 2
   - Click **Save / Push my local data** to do the first push.
5. Repeat steps 3-4 on each new device. Same PAT works.

That's it: every save on one device debounces a commit to `adhd-os-data`, and
other devices pull on focus / every 5 minutes while visible.

## D. Install as PWA

**Android Chrome:** open the app URL → ⋮ menu → **Install app** (or "Add to
Home screen"). An icon goes on your home screen; opening it launches the app
fullscreen, no browser chrome.

**Windows / macOS / Linux Chrome or Edge:** open the URL → install icon
appears in the address bar (looks like a monitor with a down-arrow) → click →
Install. The app gets its own window and a taskbar entry.

Both installs use the manifest from `vite.config.js` (`ADHD OS — a notebook
for your day`, cream theme, standalone display).

## E. Adding features and shipping them

The whole point of this setup: there's **one codebase, one deploy**. Workflow:

```
edit code locally → git push master
                  → Cloudflare Pages builds (~30s)
                  → service worker on each device detects the new version
                  → app silently updates on next open
```

You never touch a phone build. You never deploy "to two places". You just push.

## Troubleshooting

- **PWA "Install app" doesn't appear on Android:** make sure you're on Chrome
  (Firefox Android's PWA support is limited), and that you've visited the
  site at least once over HTTPS.
- **Stale app after a deploy:** force-quit the PWA and reopen, or pull-to-refresh.
  The service worker uses `autoUpdate` so this is rare.
- **Sync says "rate limit":** GitHub's authenticated API budget is 5000/hour;
  the engine batches and backs off, so this is extremely rare in practice.
- **Phone can't reach the URL after Access policy:** double-check the email
  you logged in with matches the one in the Access policy exactly.
- **Local network access during development:** `vite.config.js` has
  `server.host: true` + `preview.host: true`, so `npm run dev` prints a
  `Network:` URL reachable from your LAN. Note Windows Firewall must allow
  Node.js (Private network) and any VPN (e.g., NordVPN) must allow LAN.
