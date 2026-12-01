import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 180000,
  expect: { timeout: 15000 },
  reporter: 'list',
  outputDir: '../e2e-artifacts/test-results',
  use: {
    baseURL: 'http://127.0.0.1:5183',
    browserName: 'chromium',
    headless: true,
    acceptDownloads: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node ../server/test/e2e-server.js',
      url: 'http://127.0.0.1:5500/api/health',
      timeout: 180000,
      reuseExistingServer: false,
      env: {
        E2E_API_PORT: '5500',
      },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5183 --strictPort',
      url: 'http://127.0.0.1:5183',
      timeout: 120000,
      reuseExistingServer: false,
      env: {
        CAMPUSATTEND_API_PROXY_TARGET: 'http://127.0.0.1:5500',
      },
    },
  ],
});
