import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Vite config.
//
// Two plugins:
//   - @vitejs/plugin-react: JSX + Fast Refresh.
//   - vite-plugin-pwa: generates a service worker (workbox), a web app manifest,
//     and registers them so the app is installable on iOS, Android, and desktop.
//
// Cache strategy intent (see runtimeCaching below):
//   - App shell (HTML/JS/CSS) is precached. After first load the app boots offline.
//   - Google Fonts: CacheFirst (1 year). They never change, expensive to refetch.
//   - api.github.com: NetworkOnly. User data must always be fresh. If the user is
//     offline, sync naturally fails and we serve from localStorage — but we don't
//     want a stale GitHub response to clobber the latest write.
//   - api.audius.co: StaleWhileRevalidate (1 day). Music is best-effort; serving
//     a cached track list while we refresh in the background is fine.

export default defineConfig({
  // Bind dev + preview servers to all network interfaces so other devices on the
  // LAN (phone, tablet) can hit the app at http://<your-lan-ip>:5173 / :4173.
  // Vite prints the "Network:" URL on boot. The first run may trigger a Windows
  // Firewall prompt for Node — click "Allow access" on Private networks.
  server: { host: true },
  preview: { host: true },
  plugins: [
    react(),
    VitePWA({
      // 'autoUpdate' means a fresh app is installed silently on each release.
      // No "click to update" prompt. For a personal tool this is the right
      // default — the version on master is always the version to run.
      registerType: 'autoUpdate',

      // We include the favicon SVG so Workbox precaches it (so it shows up
      // when the app is installed). The manifest icons section also references
      // it, but Workbox needs to be told what to precache separately.
      includeAssets: ['favicon.svg'],

      // Web app manifest. Lives at /manifest.webmanifest in the built site.
      manifest: {
        name: 'ADHD OS — a notebook for your day',
        short_name: 'ADHD OS',
        description: 'A local-first daily-driver Life OS for ADHD brains. Tasks, habits, time blocks, books, training, money, notes.',
        // theme_color drives the browser chrome (status bar, address bar) when
        // installed. Paper cream matches the app background.
        theme_color: '#f6efe1',
        background_color: '#f6efe1',
        display: 'standalone',
        // Vercel deploys to root; if you later move to a sub-path, update this.
        start_url: '/',
        scope: '/',
        orientation: 'any',
        // Icons. SVG with sizes="any" is supported by Chrome/Edge/Firefox for
        // installability. iOS Safari uses the apple-touch-icon link in HTML.
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            // 'maskable' lets Android put it inside its rounded-square frame
            // without weird cropping. Our icon already has padding so it works.
            purpose: 'maskable',
          },
        ],
        // Optional categories help app stores / launchers classify the app.
        categories: ['productivity', 'lifestyle', 'health'],
      },

      workbox: {
        // Precache list: every asset emitted by Vite under these globs.
        // Default already covers JS/CSS — we just ensure the index.html and
        // favicon are in.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],

        // Cleanup old SW versions so a stale cached app isn't sticky.
        cleanupOutdatedCaches: true,

        // Runtime caching rules — applied to fetch events after the precache.
        runtimeCaching: [
          {
            // Google Fonts CSS file
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-css',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Google Fonts files (woff2 etc.)
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // GitHub API — NEVER cache. User data integrity matters more than
            // offline music. If the user is offline, sync layer falls back to
            // localStorage naturally.
            urlPattern: /^https:\/\/api\.github\.com\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            // Audius music endpoints — best-effort cache. Serving a stale
            // playlist while refreshing is fine UX.
            urlPattern: /^https:\/\/.*audius\.co\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'audius-api',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 1 day
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },

      // Dev mode: keep the SW out of the way so HMR is reliable. Devs see
      // the same HTML, but no service worker is registered locally.
      devOptions: {
        enabled: false,
      },
    }),
  ],
});
