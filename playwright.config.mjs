import { defineConfig, devices } from '@playwright/test';

import { E2E_API_ORIGIN } from './e2e/constants.mjs';

const port = Number(process.env.PLAYWRIGHT_PORT || 3000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /mobile-layout\.spec\.mjs/,
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      testMatch: /mobile-layout\.spec\.mjs/,
    },
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      ...process.env,
      NEXT_PUBLIC_API_URL: E2E_API_ORIGIN,
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'e2e-client-id.apps.googleusercontent.com',
      NEXT_PUBLIC_ENVIRONMENT: 'Development',
      PORT: String(port),
    },
  },
});