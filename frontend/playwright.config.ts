import { defineConfig, devices } from '@playwright/test';
import { E2E_BACKEND_URL, E2E_FRONTEND_URL, E2E_SECRET_KEY } from './tests/e2e/config';

export default defineConfig({
  testDir: './tests/e2e',
  // The suite shares one FastAPI/SQLite server, so serial execution avoids startup contention.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: E2E_FRONTEND_URL,
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: [
    {
      command: 'cd ../backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8010',
      url: E2E_BACKEND_URL,
      env: {
        DEBUG: 'true',
        SECRET_KEY: E2E_SECRET_KEY,
      },
      reuseExistingServer: false,
      timeout: 120 * 1000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 3010',
      url: E2E_FRONTEND_URL,
      env: {
        VITE_API_PROXY_TARGET: E2E_BACKEND_URL,
      },
      reuseExistingServer: false,
      timeout: 120 * 1000,
    },
  ],
});
