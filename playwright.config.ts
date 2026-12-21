import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const baseURL = process.env['TEST_BASE_URL'];
const api = process.env['TEST_API'] === '1';
if (api && !baseURL) {
  throw new Error('Для TEST_API=1 укажите адрес запущенного сервера в TEST_BASE_URL');
}

const hasChrome =
  process.platform === 'win32' &&
  ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].some((key) => {
    const root = process.env[key];
    return root && existsSync(join(root, 'Google/Chrome/Application/chrome.exe'));
  });

export default defineConfig({
  testDir: './e2e',
  testIgnore: api ? [] : ['**/api.spec.ts'],
  forbidOnly: !!process.env['CI'],
  use: {
    baseURL: baseURL || 'http://127.0.0.1:4389/CustomerAccount/',
    channel: hasChrome ? 'chrome' : undefined,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  globalSetup: baseURL ? undefined : './scripts/test-server.mjs',
});
