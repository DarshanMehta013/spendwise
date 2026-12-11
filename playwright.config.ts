import fs from 'node:fs';
import path from 'node:path';
import { chromium, defineConfig } from '@playwright/test';

process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';

function resolveChromiumExecutable(): string | undefined {
  const defaultPath = chromium.executablePath();
  if (defaultPath && fs.existsSync(defaultPath)) {
    return defaultPath;
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const cacheDir = path.join(localAppData, 'ms-playwright');
    if (fs.existsSync(cacheDir)) {
      const candidates = fs
        .readdirSync(cacheDir)
        .filter((entry) => entry.startsWith('chromium-'))
        .sort()
        .reverse();

      for (const dir of candidates) {
        const win64 = path.join(cacheDir, dir, 'chrome-win64', 'chrome.exe');
        if (fs.existsSync(win64)) return win64;
        const win32 = path.join(cacheDir, dir, 'chrome-win', 'chrome.exe');
        if (fs.existsSync(win32)) return win32;
      }
    }
  }

  return undefined;
}

const previewEnv: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  ),
};

if (!previewEnv.VITE_SUPABASE_URL) {
  previewEnv.VITE_SUPABASE_URL = 'https://test-project.supabase.co';
}
if (!previewEnv.VITE_SUPABASE_ANON_KEY) {
  previewEnv.VITE_SUPABASE_ANON_KEY = 'test-anon-key';
}

const resolvedExecutable = resolveChromiumExecutable();

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    serviceWorkers: 'allow',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: resolvedExecutable ? { executablePath: resolvedExecutable } : undefined,
      },
    },
  ],
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: previewEnv,
  },
});
