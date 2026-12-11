import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCachedBudget, listCachedBudgetsByMonth, putCachedBudget } from '@/lib/idb/budgetStore';
import { getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import { getDownloadRecord, putDownloadRecord } from '@/lib/idb/downloadsStore';
import {
  CACHE_NAMES,
  PERIODIC_SYNC_TAG,
  SYNC_META_KEYS,
} from '@/lib/idb/schema';
import { getCachedTransaction, listCachedTransactions, putCachedTransaction } from '@/lib/idb/transactionStore';
import {
  getPeriodicSyncStatus,
  registerPeriodicSync,
  runFallbackPeriodicRefreshIfStale,
} from '@/lib/pwa/periodicSync';
import { refreshPeriodicDataInWorker } from '@/lib/pwa/syncEngine';
import {
  saveCachedArchive,
  startBackgroundArchiveFetch,
} from '@/services/backgroundFetchService';
import {
  handleBackgroundFetchAbort,
  handleBackgroundFetchFail,
  handleBackgroundFetchSuccess,
  handlePeriodicSyncEvent,
} from '@/sw/swHandlers';
import type { StoredAuthSession } from '@/types/pwa';

const USER_ID = 'user-pbf-123';

function makeAuthSession(): StoredAuthSession {
  return {
    supabaseUrl: 'https://test-project.supabase.co',
    anonKey: 'test-anon-key',
    accessToken: 'jwt-token-123',
    userId: USER_ID,
    email: 'pbf@example.com',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  };
}

function getCurrentMonthFirstDay(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

function createMemoryCacheStorage() {
  const stores = new Map<string, Map<string, Response>>();

  const getStore = (name: string) => {
    let store = stores.get(name);
    if (!store) {
      store = new Map<string, Response>();
      stores.set(name, store);
    }
    return store;
  };

  return {
    stores,
    cacheStorage: {
      open: vi.fn(async (name: string) => {
        const store = getStore(name);
        return {
          put: vi.fn(async (req: Request | string, res: Response) => {
            const key = typeof req === 'string' ? req : req.url;
            store.set(key, res.clone());
          }),
          match: vi.fn(async (req: Request | string) => {
            const key = typeof req === 'string' ? req : req.url;
            const found = store.get(key);
            return found ? found.clone() : undefined;
          }),
          keys: vi.fn(async () =>
            Array.from(store.keys()).map((url) => new Request(`http://localhost${url}`)),
          ),
        };
      }),
      delete: vi.fn(async (name: string) => stores.delete(name)),
      keys: vi.fn(async () => Array.from(stores.keys())),
    } as unknown as CacheStorage,
  };
}

function setServiceWorkerOnNavigator(swValue: unknown): void {
  Object.defineProperty(window.navigator, 'serviceWorker', {
    configurable: true,
    value: swValue,
  });
}

function setPermissionsOnNavigator(permValue: unknown): void {
  Object.defineProperty(window.navigator, 'permissions', {
    configurable: true,
    value: permValue,
  });
}

describe('Periodic Background Sync & Background Fetch', () => {
  const originalSwDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'serviceWorker',
  );
  const originalPermDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'permissions',
  );
  const originalCreateObjectUrl = URL.createObjectURL;
  const originalRevokeObjectUrl = URL.revokeObjectURL;

  afterEach(() => {
    if (originalSwDescriptor) {
      Object.defineProperty(window.navigator, 'serviceWorker', originalSwDescriptor);
    } else {
      delete (window.navigator as unknown as Record<string, unknown>).serviceWorker;
    }

    if (originalPermDescriptor) {
      Object.defineProperty(window.navigator, 'permissions', originalPermDescriptor);
    } else {
      delete (window.navigator as unknown as Record<string, unknown>).permissions;
    }

    delete (window as unknown as Record<string, unknown>).BackgroundFetchManager;
    URL.createObjectURL = originalCreateObjectUrl;
    URL.revokeObjectURL = originalRevokeObjectUrl;
  });

  describe('registerPeriodicSync', () => {
    it('returns registered when periodicSync is supported and permission is granted', async () => {
      const registerMock = vi.fn(async () => undefined);
      setServiceWorkerOnNavigator({
        getRegistration: vi.fn(async () => ({
          periodicSync: { register: registerMock },
        })),
      });
      setPermissionsOnNavigator({
        query: vi.fn(async () => ({ state: 'granted' })),
      });

      const status = await registerPeriodicSync();
      expect(status).toBe('registered');
      expect(getPeriodicSyncStatus()).toBe('registered');
      expect(registerMock).toHaveBeenCalledWith(
        PERIODIC_SYNC_TAG,
        expect.objectContaining({ minInterval: expect.any(Number) }),
      );
    });

    it('returns denied when periodic-background-sync permission is denied', async () => {
      const registerMock = vi.fn(async () => undefined);
      setServiceWorkerOnNavigator({
        getRegistration: vi.fn(async () => ({
          periodicSync: { register: registerMock },
        })),
      });
      setPermissionsOnNavigator({
        query: vi.fn(async () => ({ state: 'denied' })),
      });

      const status = await registerPeriodicSync();
      expect(status).toBe('denied');
      expect(registerMock).not.toHaveBeenCalled();
    });

    it('returns unsupported without throwing when PeriodicSyncManager is missing', async () => {
      setServiceWorkerOnNavigator({
        getRegistration: vi.fn(async () => ({})),
      });

      const status = await registerPeriodicSync();
      expect(status).toBe('unsupported');
      expect(getPeriodicSyncStatus()).toBe('unsupported');
    });
  });

  describe('handlePeriodicSyncEvent, refreshPeriodicDataInWorker & fallback refresh', () => {
    it('refreshes transactions and current-month budgets while preserving pending_* local mutations', async () => {
      const monthFirstDay = getCurrentMonthFirstDay();
      await setSyncMeta(SYNC_META_KEYS.authSession, makeAuthSession());

      await putCachedTransaction({
        id: 'temp-pending-tx',
        userId: USER_ID,
        amount: 250,
        type: 'expense',
        category: 'Food',
        transactionDate: monthFirstDay,
        note: 'Pending local tx',
        createdAt: `${monthFirstDay}T10:00:00.000Z`,
        updatedAt: `${monthFirstDay}T10:00:00.000Z`,
        _syncStatus: 'pending_create',
        _localUpdatedAt: 1000,
      });
      await putCachedTransaction({
        id: 'srv-stale-deleted',
        userId: USER_ID,
        amount: 99,
        type: 'expense',
        category: 'Food',
        transactionDate: monthFirstDay,
        note: 'Deleted on server',
        createdAt: `${monthFirstDay}T09:00:00.000Z`,
        updatedAt: `${monthFirstDay}T09:00:00.000Z`,
        _syncStatus: 'synced',
        _localUpdatedAt: 1000,
      });

      await putCachedBudget({
        id: 'temp-pending-budget',
        userId: USER_ID,
        category: 'Travel',
        monthlyLimit: 3000,
        month: monthFirstDay,
        createdAt: `${monthFirstDay}T00:00:00.000Z`,
        updatedAt: `${monthFirstDay}T00:00:00.000Z`,
        _syncStatus: 'pending_create',
        _localUpdatedAt: 1000,
      });

      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          const url = typeof input === 'string' ? input : input.toString();
          if (url.includes('/rest/v1/transactions')) {
            return new Response(
              JSON.stringify([
                {
                  id: 'srv-fresh-tx',
                  user_id: USER_ID,
                  amount: 700,
                  type: 'income',
                  category: 'Salary',
                  transaction_date: monthFirstDay,
                  note: 'Server fresh tx',
                  created_at: `${monthFirstDay}T12:00:00.000Z`,
                  updated_at: `${monthFirstDay}T12:00:00.000Z`,
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          if (url.includes('/rest/v1/budgets')) {
            return new Response(
              JSON.stringify([
                {
                  id: 'srv-fresh-budget',
                  user_id: USER_ID,
                  category: 'Food',
                  monthly_limit: 5500,
                  month: monthFirstDay,
                  created_at: `${monthFirstDay}T00:00:00.000Z`,
                  updated_at: `${monthFirstDay}T00:00:00.000Z`,
                },
              ]),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response('Not found', { status: 404 });
        }),
      );

      await handlePeriodicSyncEvent({ tag: PERIODIC_SYNC_TAG } as PeriodicSyncEvent);

      const txs = await listCachedTransactions(USER_ID);
      expect(txs.map((t) => t.id).sort()).toEqual([
        'srv-fresh-tx',
        'temp-pending-tx',
      ]);
      expect(await getCachedTransaction('srv-stale-deleted')).toBeUndefined();

      const budgets = await listCachedBudgetsByMonth(USER_ID, monthFirstDay);
      expect(budgets.map((b) => b.id).sort()).toEqual([
        'srv-fresh-budget',
        'temp-pending-budget',
      ]);
      expect((await getCachedBudget('srv-fresh-budget'))?.monthlyLimit).toBe(5500);

      expect(typeof (await getSyncMeta<number>(SYNC_META_KEYS.lastPeriodicSync))).toBe(
        'number',
      );
    });

    it('runFallbackPeriodicRefreshIfStale skips when fresh and refreshes when stale and online', async () => {
      await setSyncMeta(SYNC_META_KEYS.authSession, makeAuthSession());
      await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, Date.now());

      const fetchSpy = vi.fn(async () => new Response('[]', { status: 200 }));
      vi.stubGlobal('fetch', fetchSpy);
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      // Fresh -> skips
      expect(await runFallbackPeriodicRefreshIfStale(USER_ID, 60_000)).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();

      // Stale -> refreshes
      await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, Date.now() - 120_000);
      expect(await runFallbackPeriodicRefreshIfStale(USER_ID, 60_000)).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(2);

      // Offline -> skips even when stale
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
      await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, Date.now() - 120_000);
      expect(await runFallbackPeriodicRefreshIfStale(USER_ID, 60_000)).toBe(false);

      // No auth session -> refreshPeriodicDataInWorker returns refreshed: false
      const noSessionRes = await refreshPeriodicDataInWorker(null);
      expect(noSessionRes.refreshed).toBe(false);
    });
  });

  describe('Background Fetch lifecycle & graceful fallback', () => {
    it('uses registration.backgroundFetch.fetch when supported and handles success, fail, abort, and saveCachedArchive', async () => {
      const { cacheStorage, stores } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);
      vi.stubGlobal('BackgroundFetchManager', function BackgroundFetchManager() {});
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      const bgFetchSpy = vi.fn(async () => ({
        id: 'mock',
        downloaded: 0,
        downloadTotal: 1024,
      }));
      setServiceWorkerOnNavigator({
        getRegistration: vi.fn(async () => ({
          backgroundFetch: { fetch: bgFetchSpy },
        })),
      });

      const record = await startBackgroundArchiveFetch(USER_ID, {
        requests: [
          'https://test-project.supabase.co/rest/v1/transactions',
          'https://test-project.supabase.co/rest/v1/budgets',
        ],
      });

      expect(bgFetchSpy).toHaveBeenCalledTimes(1);
      expect(record.status).toBe('in_progress');
      expect(record.mode).toBe('background_fetch');
      expect((await getDownloadRecord(record.id))?.status).toBe('in_progress');

      // Simulate SW backgroundfetchsuccess event with 2 endpoint responses
      const updateUISpy = vi.fn(async () => undefined);
      await handleBackgroundFetchSuccess({
        registration: {
          id: record.id,
          downloadTotal: 1024,
          matchAll: async () => [
            {
              responseReady: Promise.resolve(
                new Response(JSON.stringify([{ id: 'tx-1', amount: 100 }]), {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                }),
              ),
            },
            {
              responseReady: Promise.resolve(
                new Response(JSON.stringify([{ id: 'b-1', category: 'Food' }]), {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                }),
              ),
            },
          ],
        },
        updateUI: updateUISpy,
      } as unknown as BackgroundFetchUpdateUIEvent);

      expect(updateUISpy).toHaveBeenCalledWith({ title: 'SpendWise Archive Ready' });
      const completed = await getDownloadRecord(record.id);
      expect(completed?.status).toBe('completed');
      expect(completed?.cacheKeys).toEqual([
        `/__spendwise_downloads__/${record.id}/0`,
        `/__spendwise_downloads__/${record.id}/1`,
      ]);
      expect(completed?.downloadedBytes).toBeGreaterThan(0);

      const downloadsCache = stores.get(CACHE_NAMES.downloads);
      expect(downloadsCache?.size).toBe(2);

      // Verify saveCachedArchive merges the two cached responses into one downloadable JSON file
      const createObjectUrlSpy = vi.fn(() => 'blob:archive-url');
      URL.createObjectURL = createObjectUrlSpy;
      URL.revokeObjectURL = vi.fn();
      const anchorClickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => undefined);

      const saved = await saveCachedArchive(record.id);
      expect(saved).toBe(true);
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);

      // Verify backgroundfetchfail & backgroundfetchabort handlers
      await putDownloadRecord({
        ...record,
        id: 'bg-fail-id',
        status: 'in_progress',
      });
      const failUiSpy = vi.fn(async () => undefined);
      await handleBackgroundFetchFail({
        registration: { id: 'bg-fail-id', failureReason: 'network-error' },
        updateUI: failUiSpy,
      } as unknown as BackgroundFetchUpdateUIEvent);
      expect(failUiSpy).toHaveBeenCalledWith({ title: 'SpendWise Archive Failed' });
      expect((await getDownloadRecord('bg-fail-id'))?.status).toBe('failed');
      expect((await getDownloadRecord('bg-fail-id'))?.error).toContain('network-error');

      await putDownloadRecord({
        ...record,
        id: 'bg-abort-id',
        status: 'in_progress',
      });
      await handleBackgroundFetchAbort({
        registration: { id: 'bg-abort-id' },
      } as unknown as BackgroundFetchEvent);
      expect((await getDownloadRecord('bg-abort-id'))?.status).toBe('aborted');
    });

    it('falls back to direct fetch and offline IDB snapshot when BackgroundFetchManager is unsupported or rejects', async () => {
      const { cacheStorage, stores } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);
      URL.createObjectURL = vi.fn(() => 'blob:fallback-url');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

      // Case 1: Unsupported (no BackgroundFetchManager), online with direct fetch
      delete (window as unknown as Record<string, unknown>).BackgroundFetchManager;
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          const url = typeof input === 'string' ? input : input.toString();
          if (url.includes('/transactions')) {
            return new Response(JSON.stringify([{ id: 'tx-fb', amount: 350 }]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify([{ id: 'b-fb', category: 'Food' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );

      const fallbackFetchRecord = await startBackgroundArchiveFetch(USER_ID, {
        requests: [
          'https://test-project.supabase.co/rest/v1/transactions',
          'https://test-project.supabase.co/rest/v1/budgets',
        ],
      });
      expect(fallbackFetchRecord.status).toBe('completed');
      expect(fallbackFetchRecord.mode).toBe('fallback_fetch');
      expect(fallbackFetchRecord.cacheKeys).toHaveLength(1);

      const cachedResp = stores
        .get(CACHE_NAMES.downloads)
        ?.get(fallbackFetchRecord.cacheKeys[0]);
      const parsedArchive = (await cachedResp?.json()) as {
        userId: string;
        transactions: Array<{ id: string }>;
        budgets: Array<{ id: string }>;
      };
      expect(parsedArchive.userId).toBe(USER_ID);
      expect(parsedArchive.transactions[0].id).toBe('tx-fb');
      expect(parsedArchive.budgets[0].id).toBe('b-fb');

      // Case 2: BackgroundFetchManager present, but fetch() rejects AND offline -> falls back to offline_snapshot from IDB
      vi.stubGlobal('BackgroundFetchManager', function BackgroundFetchManager() {});
      setServiceWorkerOnNavigator({
        getRegistration: vi.fn(async () => ({
          backgroundFetch: {
            fetch: vi.fn(async () => {
              throw new DOMException('Not allowed', 'NotAllowedError');
            }),
          },
        })),
      });

      await putCachedTransaction({
        id: 'idb-snap-tx',
        userId: USER_ID,
        amount: 880,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Offline snapshot tx',
        createdAt: '2026-05-14T10:00:00.000Z',
        updatedAt: '2026-05-14T10:00:00.000Z',
        _syncStatus: 'synced',
        _localUpdatedAt: 1000,
      });

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
      const snapshotRecord = await startBackgroundArchiveFetch(USER_ID);
      expect(snapshotRecord.status).toBe('completed');
      expect(snapshotRecord.mode).toBe('offline_snapshot');
      const snapResp = stores
        .get(CACHE_NAMES.downloads)
        ?.get(snapshotRecord.cacheKeys[0]);
      const snapPayload = (await snapResp?.json()) as {
        transactions: Array<{ id: string }>;
      };
      expect(snapPayload.transactions.map((t) => t.id)).toContain('idb-snap-tx');
    });
  });
});
