import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const hasChrome =
  process.platform === 'win32' &&
  ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].some((key) => {
    const root = process.env[key];
    return root && existsSync(join(root, 'Google/Chrome/Application/chrome.exe'));
  });

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env['CI'],
  use: {
    baseURL: 'http://127.0.0.1:4389/CustomerAccount/',
    channel: hasChrome ? 'chrome' : undefined,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  globalSetup: './scripts/test-server.mjs',
});
