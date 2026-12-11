import { defineConfig } from '@playwright/test';

/**
 * End to end tests of the rules the app keeps for the person, run in the system's Chrome against the dev server and
 * a local relay: `BUCCANET_RELAY=http://127.0.0.1:8768 npm run e2e`. The dev server starts unless one already runs.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: '.tmp/e2e-results',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8759',
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    locale: 'en-US',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:8759',
    reuseExistingServer: true,
  },
});
