import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const ROOT = '../..';
const ENV_FILE = '../.env';
const API_HEALTH_URL = 'http://127.0.0.1:3000/docs/';
const PANEL_URL = 'http://localhost:5173';
const STOP = { signal: 'SIGTERM', timeout: 5000 } as const;

if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const env = {
  POSTGRES_DB: 'esign_test',
  REDIS_DB: '1',
  JWT_SECRET: randomBytes(32).toString('hex'),
  UPLOAD_DIR: mkdtempSync(join(tmpdir(), 'esign-e2e-')),
};

export default defineConfig({
  testDir: '.',
  workers: 1,
  use: { baseURL: PANEL_URL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'api',
      cwd: ROOT,
      command: 'npx prisma generate && npx prisma migrate deploy && node src/api/server.ts',
      url: API_HEALTH_URL,
      env,
      reuseExistingServer: false,
      gracefulShutdown: STOP,
    },
    {
      name: 'worker',
      cwd: ROOT,
      command: 'node src/worker/main.ts',
      wait: { stdout: /waiting for verification jobs/ },
      stdout: 'pipe',
      env,
      gracefulShutdown: STOP,
    },
    {
      name: 'panel',
      command: 'npx vite',
      cwd: '..',
      url: PANEL_URL,
      reuseExistingServer: false,
      gracefulShutdown: STOP,
    },
  ],
});
