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
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
