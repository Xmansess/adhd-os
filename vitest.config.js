import { defineConfig } from 'vitest/config';

// Standalone Vitest config (does NOT import vite.config.js, so the PWA/service-worker
// plugin never loads in the test runner). Phase 1 tests are pure logic → node env.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
