import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  use: {
    ...devices['Desktop Chrome'],
    // CI uses the Chrome that comes with the runner, so there is nothing to download.
    ...(isCI && { channel: 'chrome' }),
    baseURL: 'http://localhost:4300',
    // It would answer the requests that some tests hold back or change.
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
  webServer: [
    {
      // The app as it is published, never an older build.
      command: 'npm run build && sirv dist/browser --single index.csr.html --port 4300 --quiet',
      // sirv prefers a PORT from outside to the option.
      env: { PORT: '4300' },
      url: 'http://localhost:4300',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // Once more as on GitHub Pages
      command: 'npm run build:pages && node --experimental-strip-types e2e/pages-server.ts',
      url: 'http://localhost:4301/solarsystem/',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
