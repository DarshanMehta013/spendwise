import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type BrowserContext, type Page, type Route } from '@playwright/test';

const TEST_USER_ID = '00000000-0000-4000-8000-000000000101';
const TEST_USER_EMAIL = 'pwa-e2e@spendwise.test';

function resolveSupabaseUrl(): string {
  const fromProcess = process.env.VITE_SUPABASE_URL?.trim();
  if (fromProcess && !fromProcess.includes('your-project-id')) {
    return fromProcess;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^VITE_SUPABASE_URL=(.+)$/m);
    if (match) {
      const value = match[1].trim().replace(/^['"]|['"]$/g, '');
      if (value && !value.includes('your-project-id')) {
        return value;
      }
    }
  }

  return 'https://test-project.supabase.co';
}

function getSupabaseStorageKey(): string {
  const url = resolveSupabaseUrl();
  const projectRef = new URL(url).hostname.split('.')[0] || 'test-project';
  return `sb-${projectRef}-auth-token`;
}

function getCurrentMonthFirstDay(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function createTestSessionPayload() {
  const expiresAt = Math.floor(Date.now() / 1000) + 86_400;
  return {
    access_token: 'e2e-test-access-token',
    refresh_token: 'e2e-test-refresh-token',
    token_type: 'bearer',
    expires_in: 86_400,
    expires_at: expiresAt,
    user: {
      id: TEST_USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: TEST_USER_EMAIL,
      email_confirmed_at: '2026-01-01T00:00:00.000Z',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { full_name: 'SpendWise E2E User' },
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
  };
}

interface MockSupabaseState {
  transactions: Array<Record<string, unknown>>;
  budgets: Array<Record<string, unknown>>;
  profile: Record<string, unknown>;
  postTransactionsCount: number;
  getTransactionsCount: number;
  getBudgetsCount: number;
}

async function setupSupabaseMocks(context: BrowserContext): Promise<MockSupabaseState> {
  const monthFirstDay = getCurrentMonthFirstDay();
  const todayIso = getTodayIso();

  const state: MockSupabaseState = {
    transactions: [
      {
        id: '11111111-1111-4111-8111-000000000001',
        user_id: TEST_USER_ID,
        amount: 1250,
        type: 'expense',
        category: 'Food',
        transaction_date: todayIso,
        note: 'Grocery Run',
        created_at: `${todayIso}T09:00:00.000Z`,
        updated_at: `${todayIso}T09:00:00.000Z`,
      },
      {
        id: '11111111-1111-4111-8111-000000000002',
        user_id: TEST_USER_ID,
        amount: 50000,
        type: 'income',
        category: 'Salary',
        transaction_date: monthFirstDay,
        note: 'Monthly Paycheck',
        created_at: `${monthFirstDay}T08:00:00.000Z`,
        updated_at: `${monthFirstDay}T08:00:00.000Z`,
      },
    ],
    budgets: [
      {
        id: '22222222-2222-4222-8222-000000000001',
        user_id: TEST_USER_ID,
        category: 'Food',
        monthly_limit: 8000,
        month: monthFirstDay,
        created_at: `${monthFirstDay}T00:00:00.000Z`,
        updated_at: `${monthFirstDay}T00:00:00.000Z`,
      },
    ],
    profile: {
      id: TEST_USER_ID,
      email: TEST_USER_EMAIL,
      full_name: 'SpendWise E2E User',
      avatar_url: null,
      default_currency: 'INR',
      date_format: 'MMM d, yyyy',
      theme_preference: 'light',
      show_budget_overview: true,
      show_recent_transactions: true,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
    postTransactionsCount: 0,
    getTransactionsCount: 0,
    getBudgetsCount: 0,
  };

  const sessionPayload = createTestSessionPayload();

  const fulfillJson = async (
    route: Route,
    status: number,
    data: unknown,
    extraHeaders: Record<string, string> = {},
  ) => {
    await route.fulfill({
      status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Expose-Headers': 'Content-Range',
        ...extraHeaders,
      },
      body: JSON.stringify(data),
    });
  };

  await context.route('**/auth/v1/**', async (route) => {
    const req = route.request();
    const url = req.url();
    if (url.includes('/auth/v1/user')) {
      await fulfillJson(route, 200, sessionPayload.user);
      return;
    }
    if (url.includes('/auth/v1/token')) {
      await fulfillJson(route, 200, sessionPayload);
      return;
    }
    await fulfillJson(route, 200, {});
  });

  await context.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    const url = new URL(req.url());
    const accept = req.headers()['accept'] ?? '';
    const wantsObject = accept.includes('application/vnd.pgrst.object+json');

    if (method === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': '*',
        },
      });
      return;
    }

    if (url.pathname.endsWith('/profiles')) {
      if (method === 'PATCH') {
        const patch = (req.postDataJSON() ?? {}) as Record<string, unknown>;
        state.profile = {
          ...state.profile,
          ...patch,
          updated_at: new Date().toISOString(),
        };
      }
      await fulfillJson(
        route,
        200,
        wantsObject ? state.profile : [state.profile],
      );
      return;
    }

    if (url.pathname.endsWith('/transactions')) {
      if (method === 'GET') {
        state.getTransactionsCount += 1;
        const rows = state.transactions;
        const contentRange =
          rows.length === 0 ? '*/0' : `0-${rows.length - 1}/${rows.length}`;
        await fulfillJson(route, 200, rows, {
          'Content-Range': contentRange,
        });
        return;
      }

      if (method === 'POST') {
        state.postTransactionsCount += 1;
        const body = (req.postDataJSON() ?? {}) as Record<string, unknown>;
        const nowIso = new Date().toISOString();
        const created = {
          id: `11111111-1111-4111-8111-${String(100 + state.postTransactionsCount).padStart(12, '0')}`,
          user_id: body.user_id ?? TEST_USER_ID,
          amount: Number(body.amount ?? 0),
          type: body.type ?? 'expense',
          category: body.category ?? 'Food',
          transaction_date: body.transaction_date ?? todayIso,
          note: body.note ?? null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        state.transactions = [created, ...state.transactions];
        await fulfillJson(route, 201, wantsObject ? created : [created]);
        return;
      }

      if (method === 'PATCH') {
        const body = (req.postDataJSON() ?? {}) as Record<string, unknown>;
        const idFilter = url.searchParams.get('id')?.replace(/^eq\./, '');
        let updated: Record<string, unknown> | null = null;
        state.transactions = state.transactions.map((tx) => {
          if (tx.id === idFilter) {
            updated = { ...tx, ...body, updated_at: new Date().toISOString() };
            return updated;
          }
          return tx;
        });
        const payload = updated ? (wantsObject ? updated : [updated]) : [];
        await fulfillJson(route, 200, payload);
        return;
      }

      if (method === 'DELETE') {
        const idFilter = url.searchParams.get('id')?.replace(/^eq\./, '');
        state.transactions = state.transactions.filter((tx) => tx.id !== idFilter);
        await route.fulfill({
          status: 204,
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
        return;
      }
    }

    if (url.pathname.endsWith('/budgets')) {
      if (method === 'GET') {
        state.getBudgetsCount += 1;
        const monthFilter = url.searchParams.get('month')?.replace(/^eq\./, '');
        const rows = monthFilter
          ? state.budgets.filter((b) => b.month === monthFilter)
          : state.budgets;
        await fulfillJson(route, 200, rows);
        return;
      }

      if (method === 'POST') {
        const body = (req.postDataJSON() ?? {}) as Record<string, unknown>;
        const nowIso = new Date().toISOString();
        const created = {
          id: `22222222-2222-4222-8222-${String(Date.now()).slice(-12).padStart(12, '0')}`,
          user_id: body.user_id ?? TEST_USER_ID,
          category: body.category ?? 'Food',
          monthly_limit: Number(body.monthly_limit ?? 0),
          month: body.month ?? monthFirstDay,
          created_at: nowIso,
          updated_at: nowIso,
        };
        state.budgets = [...state.budgets, created];
        await fulfillJson(route, 201, wantsObject ? created : [created]);
        return;
      }

      if (method === 'DELETE') {
        const idFilter = url.searchParams.get('id')?.replace(/^eq\./, '');
        state.budgets = state.budgets.filter((b) => b.id !== idFilter);
        await route.fulfill({
          status: 204,
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
        return;
      }
    }

    await fulfillJson(route, 200, []);
  });

  return state;
}

async function seedAuthenticatedSession(page: Page): Promise<void> {
  const storageKey = getSupabaseStorageKey();
  const session = createTestSessionPayload();

  await page.goto('/login', { waitUntil: 'networkidle' });
  await waitForActiveServiceWorker(page);

  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: storageKey, value: session },
  );
}

async function waitForActiveServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(
      reg.active &&
        reg.active.state === 'activated' &&
        navigator.serviceWorker.controller,
    );
  });
}

function attachErrorListeners(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

test.describe('Milestone 1 — PWA Manifest, Service Worker, Smart Caching & Offline Fallback', () => {
  test('serves a valid standalone manifest with reachable icons and activates the service worker cleanly', async ({
    page,
    request,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    const manifestResponse = await request.get('/manifest.webmanifest');
    expect(manifestResponse.status()).toBe(200);
    const manifest = (await manifestResponse.json()) as {
      name?: string;
      short_name?: string;
      display?: string;
      start_url?: string;
      icons?: Array<{ src: string; sizes?: string; type?: string; purpose?: string }>;
    };

    expect(manifest.display).toBe('standalone');
    expect(manifest.short_name).toBe('SpendWise');
    expect(manifest.start_url).toBe('/');
    expect(Array.isArray(manifest.icons)).toBe(true);

    const icon192 = manifest.icons?.find((icon) => icon.sizes === '192x192');
    const icon512 = manifest.icons?.find((icon) => icon.sizes === '512x512');
    expect(icon192).toBeDefined();
    expect(icon512).toBeDefined();

    for (const icon of manifest.icons ?? []) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status(), `Manifest icon ${icon.src} should return 200`).toBe(200);
      const body = await iconRes.body();
      expect(body.byteLength, `Manifest icon ${icon.src} should be non-empty`).toBeGreaterThan(0);
    }

    await page.goto('/login', { waitUntil: 'networkidle' });
    await waitForActiveServiceWorker(page);

    const swDetails = await page.evaluate(async () => {
      const manifestLink = document.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? null;
      const reg = await navigator.serviceWorker.ready;
      return {
        manifestLink,
        activeState: reg.active?.state ?? null,
        hasController: Boolean(navigator.serviceWorker.controller),
      };
    });

    expect(swDetails.manifestLink).toBe('/manifest.webmanifest');
    expect(swDetails.activeState).toBe('activated');
    expect(swDetails.hasController).toBe(true);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('caches visited routes, static JS/CSS assets, images, and fonts for offline loading', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/login', { waitUntil: 'networkidle' });
    await waitForActiveServiceWorker(page);

    await page.goto('/foundation', { waitUntil: 'networkidle' });

    await expect
      .poll(async () => {
        return page.evaluate(async () => {
          const pagesCache = await caches.open('spendwise-pages-v1');
          const keys = await pagesCache.keys();
          const paths = keys.map((req) => new URL(req.url).pathname);
          return paths.includes('/login') && paths.includes('/foundation');
        });
      })
      .toBe(true);

    const cacheInventory = await page.evaluate(async () => {
      const cacheNames = await caches.keys();
      const allUrls: string[] = [];
      for (const name of cacheNames) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        for (const req of keys) {
          allUrls.push(new URL(req.url).pathname);
        }
      }
      return {
        hasJs: allUrls.some((u) => u.endsWith('.js')),
        hasCss: allUrls.some((u) => u.endsWith('.css')),
        hasWoff2: allUrls.some((u) => u.endsWith('.woff2')),
        hasIcon192: allUrls.some((u) => u === '/icons/icon-192.png'),
        hasFavicon: allUrls.some((u) => u === '/favicon.svg'),
        hasOfflineHtml: allUrls.some((u) => u === '/offline.html'),
      };
    });

    expect(cacheInventory.hasJs).toBe(true);
    expect(cacheInventory.hasCss).toBe(true);
    expect(cacheInventory.hasWoff2).toBe(true);
    expect(cacheInventory.hasIcon192).toBe(true);
    expect(cacheInventory.hasFavicon).toBe(true);
    expect(cacheInventory.hasOfflineHtml).toBe(true);

    const failedAssetRequests: string[] = [];
    page.on('requestfailed', (req) => {
      const url = new URL(req.url());
      if (url.origin === 'http://127.0.0.1:4173') {
        failedAssetRequests.push(`${req.resourceType()}:${url.pathname}`);
      }
    });

    await context.setOffline(true);

    const loginResponse = await page.goto('/login', { waitUntil: 'load' });
    expect(loginResponse?.status()).toBe(200);
    await expect(page.locator('#root')).not.toBeEmpty();
    await expect(page.getByText('SpendWise').first()).toBeVisible();

    const foundationResponse = await page.goto('/foundation', { waitUntil: 'load' });
    expect(foundationResponse?.status()).toBe(200);
    await expect(page.locator('#root')).not.toBeEmpty();

    const offlineAssetChecks = await page.evaluate(async () => {
      await document.fonts.ready;
      const loadedFonts = Array.from(document.fonts).filter((f) => f.status === 'loaded').length;

      const [iconRes, svgRes, manifestRes] = await Promise.all([
        fetch('/icons/icon-192.png'),
        fetch('/favicon.svg'),
        fetch('/manifest.webmanifest'),
      ]);

      return {
        loadedFonts,
        iconStatus: iconRes.status,
        svgStatus: svgRes.status,
        manifestStatus: manifestRes.status,
      };
    });

    expect(offlineAssetChecks.loadedFonts).toBeGreaterThan(0);
    expect(offlineAssetChecks.iconStatus).toBe(200);
    expect(offlineAssetChecks.svgStatus).toBe(200);
    expect(offlineAssetChecks.manifestStatus).toBe(200);
    expect(failedAssetRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('renders the custom offline fallback screen on uncached routes when offline', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);

    await page.goto('/login', { waitUntil: 'networkidle' });
    await waitForActiveServiceWorker(page);

    await context.setOffline(true);

    const response = await page.goto('/uncached-report-xyz', { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    expect(page.url()).not.toContain('chrome-error');

    const fallbackCard = page.getByTestId('offline-fallback-screen');
    await expect(fallbackCard).toBeVisible();
    await expect(fallbackCard.getByRole('heading', { name: "You're Offline" })).toBeVisible();
    await expect(fallbackCard.getByRole('button', { name: 'Try Again' })).toBeVisible();
    await expect(fallbackCard.getByRole('link', { name: 'Dashboard' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

test.describe('Milestones 2–4 — IndexedDB Offline Persistence, Optimistic UI, Sync Replay, Periodic Sync & Background Fetch', () => {
  test('persists authenticated views and IndexedDB transactions/budgets across offline reloads with zero failed assets', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await setupSupabaseMocks(context);
    await seedAuthenticatedSession(page);

    // Visit authenticated views online so routes, chunks, and IndexedDB data are populated
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByText('Grocery Run').first()).toBeVisible();

    await page.goto('/transactions', { waitUntil: 'networkidle' });
    await expect(page.locator('tbody').getByText('Grocery Run')).toBeVisible();

    await page.goto('/budgets', { waitUntil: 'networkidle' });
    await expect(page.getByText('Food').first()).toBeVisible();

    await page.goto('/settings', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('offline-archive-card')).toBeVisible();

    // Ensure all visited routes are cached in spendwise-pages-v1
    await expect
      .poll(async () => {
        return page.evaluate(async () => {
          const cache = await caches.open('spendwise-pages-v1');
          const paths = (await cache.keys()).map((r) => new URL(r.url).pathname);
          return ['/dashboard', '/transactions', '/budgets', '/settings'].every((p) =>
            paths.includes(p),
          );
        });
      })
      .toBe(true);

    const failedAssetRequests: string[] = [];
    page.on('requestfailed', (req) => {
      const url = new URL(req.url());
      if (url.origin === 'http://127.0.0.1:4173') {
        failedAssetRequests.push(`${req.resourceType()}:${url.pathname}`);
      }
    });

    // Switch offline and reload authenticated routes
    await context.setOffline(true);

    const dashRes = await page.goto('/dashboard', { waitUntil: 'load' });
    expect(dashRes?.status()).toBe(200);
    await expect(page.getByTestId('offline-status-pill')).toContainText('Offline');
    await expect(page.getByText('Grocery Run').first()).toBeVisible();

    const txRes = await page.goto('/transactions', { waitUntil: 'load' });
    expect(txRes?.status()).toBe(200);
    await expect(page.locator('tbody').getByText('Grocery Run')).toBeVisible();
    await expect(page.locator('tbody').getByText('Monthly Paycheck')).toBeVisible();

    const budgetsRes = await page.goto('/budgets', { waitUntil: 'load' });
    expect(budgetsRes?.status()).toBe(200);
    await expect(page.getByText('Food').first()).toBeVisible();

    expect(failedAssetRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('supports offline optimistic UI creation, persists pending state across reload, and replays online once without duplication', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const mockState = await setupSupabaseMocks(context);
    await seedAuthenticatedSession(page);

    await page.goto('/transactions', { waitUntil: 'networkidle' });
    await expect(page.locator('tbody').getByText('Grocery Run')).toBeVisible();

    await expect
      .poll(async () => {
        return page.evaluate(async () => {
          const cache = await caches.open('spendwise-pages-v1');
          const paths = (await cache.keys()).map((r) => new URL(r.url).pathname);
          return paths.includes('/transactions');
        });
      })
      .toBe(true);

    // Go offline and create a new transaction via UI modal
    await context.setOffline(true);
    await expect(page.getByTestId('offline-status-pill')).toContainText('Offline');

    await page.getByRole('button', { name: 'Add Transaction' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.locator('input[name="amount"]').fill('425');
    await dialog.locator('#tx-note').fill('Offline Coffee Beans');
    await dialog.getByRole('button', { name: 'Add Transaction' }).click();
    await expect(dialog).toBeHidden();

    // Immediately appears with pending sync badge and pending outbox count
    const pendingRow = page
      .locator('tbody tr[data-sync-status="pending"]')
      .filter({ hasText: 'Offline Coffee Beans' });
    await expect(pendingRow).toBeVisible();
    await expect(pendingRow).toContainText('Pending sync');
    await expect(page.getByTestId('offline-status-pill')).toContainText('1 pending');

    // Reload while still offline — optimistic record persists in IndexedDB
    await page.reload({ waitUntil: 'load' });
    await expect(
      page
        .locator('tbody tr[data-sync-status="pending"]')
        .filter({ hasText: 'Offline Coffee Beans' }),
    ).toBeVisible();

    // Restore connectivity and let Background Sync / online fallback replay outbox
    await context.setOffline(false);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('online'));
    });

    // Wait for outbox in IndexedDB to empty and UI to reconcile to synced
    await expect
      .poll(async () => {
        return page.evaluate(async () => {
          return new Promise<number>((resolve, reject) => {
            const req = indexedDB.open('spendwise-offline-db', 1);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('outbox', 'readonly');
              const countReq = tx.objectStore('outbox').count();
              countReq.onsuccess = () => {
                db.close();
                resolve(countReq.result);
              };
              countReq.onerror = () => {
                db.close();
                reject(countReq.error);
              };
            };
          });
        });
      })
      .toBe(0);

    // Exactly 1 POST request sent — zero duplicates
    expect(mockState.postTransactionsCount).toBe(1);

    await expect(page.locator('tbody tr[data-sync-status="pending"]')).toHaveCount(0);
    await expect(
      page
        .locator('tbody tr[data-sync-status="synced"]')
        .filter({ hasText: 'Offline Coffee Beans' }),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('handles Periodic Background Sync registration and stale visibility fallback cleanly without errors', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    const mockState = await setupSupabaseMocks(context);
    await seedAuthenticatedSession(page);

    await page.goto('/settings', { waitUntil: 'networkidle' });
    const archiveCard = page.getByTestId('offline-archive-card');
    await expect(archiveCard).toBeVisible();
    await expect(archiveCard).toContainText('Periodic Background Sync');

    // Simulate stale lastPeriodicSync timestamp in IDB and trigger visibilitychange fallback
    await page.evaluate(async () => {
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('spendwise-offline-db', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('syncMeta', 'readwrite');
          tx.objectStore('syncMeta').put({
            key: 'lastPeriodicSync',
            value: 0,
            updatedAt: Date.now(),
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      });
    });

    const txCountBefore = mockState.getTransactionsCount;
    const budgetCountBefore = mockState.getBudgetsCount;

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await expect
      .poll(() => mockState.getTransactionsCount > txCountBefore && mockState.getBudgetsCount > budgetCountBefore)
      .toBe(true);

    const updatedPeriodicTs = await page.evaluate(async () => {
      return new Promise<number | null>((resolve, reject) => {
        const req = indexedDB.open('spendwise-offline-db', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('syncMeta', 'readonly');
          const getReq = tx.objectStore('syncMeta').get('lastPeriodicSync');
          getReq.onsuccess = () => {
            db.close();
            const record = getReq.result as { value?: number } | undefined;
            resolve(typeof record?.value === 'number' ? record.value : null);
          };
        };
      });
    });

    expect(updatedPeriodicTs).not.toBeNull();
    expect(updatedPeriodicTs!).toBeGreaterThan(0);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('handles Background Fetch (mocked registration + unsupported fallback download & offline cache)', async ({
    context,
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await setupSupabaseMocks(context);
    await seedAuthenticatedSession(page);

    await page.goto('/settings', { waitUntil: 'networkidle' });
    const archiveCard = page.getByTestId('offline-archive-card');
    await expect(archiveCard).toBeVisible();

    // (a) Mocked registration.backgroundFetch returning a completed fetch registration + Cache Storage entry
    await page.evaluate(async () => {
      const win = window as unknown as Record<string, unknown>;
      if (!('BackgroundFetchManager' in win)) {
        win.BackgroundFetchManager = function BackgroundFetchManager() {};
      }

      const originalGetReg = navigator.serviceWorker.getRegistration.bind(
        navigator.serviceWorker,
      );
      navigator.serviceWorker.getRegistration = async (clientUrl?: string | URL) => {
        const reg = await originalGetReg(clientUrl as string | undefined);
        if (!reg) return undefined;
        Object.defineProperty(reg, 'backgroundFetch', {
          configurable: true,
          value: {
            fetch: async (id: string) => {
              const cache = await caches.open('spendwise-downloads-v1');
              await cache.put(
                `/__spendwise_downloads__/${id}/0`,
                new Response(JSON.stringify([{ id: 'mock-tx', amount: 100 }]), {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                }),
              );
              return {
                id,
                downloaded: 64,
                downloadTotal: 64,
              };
            },
          },
        });
        return reg;
      };
    });

    await page.getByTestId('download-archive-btn').click();
    await expect(archiveCard).toContainText('Background Fetch');
    await expect(archiveCard).toContainText('Download in progress...');

    // (b) Unsupported fallback path: delete window.BackgroundFetchManager -> direct fallback + file download
    await page.reload({ waitUntil: 'networkidle' });
    await page.evaluate(() => {
      delete (window as unknown as Record<string, unknown>).BackgroundFetchManager;
    });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('download-archive-btn').click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/^spendwise-archive-\d{4}-\d{2}-\d{2}\.json$/);

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const archiveJson = JSON.parse(fs.readFileSync(downloadPath!, 'utf8')) as {
      exportedAt: string;
      userId: string;
      transactions: Array<{ note?: string }>;
      budgets: Array<{ category?: string }>;
    };
    expect(archiveJson.userId).toBe(TEST_USER_ID);
    expect(archiveJson.transactions.length).toBeGreaterThanOrEqual(2);
    expect(archiveJson.budgets.length).toBeGreaterThanOrEqual(1);

    // Verify Cache Storage spendwise-downloads-v1 and IDB downloads store both contain the completed archive
    const persistenceCheck = await page.evaluate(async () => {
      const cache = await caches.open('spendwise-downloads-v1');
      const cacheKeys = await cache.keys();

      const downloads = await new Promise<Array<{ status: string; mode: string }>>(
        (resolve, reject) => {
          const req = indexedDB.open('spendwise-offline-db', 1);
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const db = req.result;
            const tx = db.transaction('downloads', 'readonly');
            const getAllReq = tx.objectStore('downloads').getAll();
            getAllReq.onsuccess = () => {
              db.close();
              resolve(getAllReq.result as Array<{ status: string; mode: string }>);
            };
          };
        },
      );

      return {
        cacheCount: cacheKeys.length,
        hasCompletedFallback: downloads.some(
          (d) => d.status === 'completed' && d.mode === 'fallback_fetch',
        ),
      };
    });

    expect(persistenceCheck.cacheCount).toBeGreaterThan(0);
    expect(persistenceCheck.hasCompletedFallback).toBe(true);
    await expect(archiveCard.getByRole('button', { name: 'Save File' }).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
