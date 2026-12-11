import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCachedBudget, listCachedBudgetsByMonth, putCachedBudget } from '@/lib/idb/budgetStore';
import { getSyncMeta, putRecord, setSyncMeta } from '@/lib/idb/db';
import { putDownloadRecord } from '@/lib/idb/downloadsStore';
import {
  acquireSyncLease,
  enqueueMutation,
  listUserOutbox,
  releaseSyncLease,
} from '@/lib/idb/outboxStore';
import { markProfileSynced } from '@/lib/idb/profileStore';
import {
  BACKGROUND_SYNC_TAG,
  CACHE_NAMES,
  IDB_STORES,
  PERIODIC_SYNC_TAG,
  SYNC_META_KEYS,
} from '@/lib/idb/schema';
import {
  getCachedTransaction,
  listCachedTransactions,
  putCachedTransaction,
  queryCachedTransactions,
} from '@/lib/idb/transactionStore';
import { registerPeriodicSync } from '@/lib/pwa/periodicSync';
import { flushOutbox, type SyncTransport } from '@/lib/pwa/syncEngine';
import {
  saveCachedArchive,
  startBackgroundArchiveFetch,
} from '@/services/backgroundFetchService';
import { createBudget, updateBudget } from '@/services/budgetService';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '@/services/transactionService';
import {
  handleBackgroundFetchAbort,
  handleBackgroundFetchFail,
  handleBackgroundFetchSuccess,
  handlePeriodicSyncEvent,
  handleSyncEvent,
} from '@/sw/swHandlers';
import type { Budget, Transaction, TransactionFiltersState, UserProfile } from '@/types';
import type {
  CachedTransaction,
  OutboxMutation,
  StoredAuthSession,
} from '@/types/pwa';

const USER_ID = 'user-challenger-1';

function makeAuthSession(overrides: Partial<StoredAuthSession> = {}): StoredAuthSession {
  return {
    supabaseUrl: 'https://test-project.supabase.co',
    anonKey: 'test-anon-key',
    accessToken: 'jwt-challenger-token',
    userId: USER_ID,
    email: 'challenger@example.com',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    ...overrides,
  };
}

function makeServerTx(id: string, overrides: Partial<Transaction> = {}): Transaction {
  return {
    id,
    userId: USER_ID,
    amount: overrides.amount ?? 150,
    type: overrides.type ?? 'expense',
    category: overrides.category ?? 'Food',
    transactionDate: overrides.transactionDate ?? '2026-05-14',
    note: overrides.note === undefined ? 'Server note' : overrides.note,
    createdAt: overrides.createdAt ?? '2026-05-14T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-05-14T10:00:00.000Z',
  };
}

function makeServerBudget(id: string, overrides: Partial<Budget> = {}): Budget {
  return {
    id,
    userId: USER_ID,
    category: overrides.category ?? 'Food',
    monthlyLimit: overrides.monthlyLimit ?? 5000,
    month: overrides.month ?? '2026-05-01',
    createdAt: overrides.createdAt ?? '2026-05-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-05-01T00:00:00.000Z',
  };
}

function makeCachedTx(overrides: Partial<CachedTransaction> = {}): CachedTransaction {
  return {
    ...makeServerTx(overrides.id ?? 'tx-1', overrides),
    _syncStatus: overrides._syncStatus ?? 'synced',
    _clientMutationId: overrides._clientMutationId,
    _localUpdatedAt: overrides._localUpdatedAt ?? Date.now(),
  };
}

function makeFilters(
  overrides: Partial<TransactionFiltersState> = {},
): TransactionFiltersState {
  return {
    search: '',
    type: 'all',
    category: 'all',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: '',
    sortBy: 'newest',
    ...overrides,
  };
}

function makeMockTransport(overrides: Partial<SyncTransport> = {}): SyncTransport {
  return {
    createTransaction: vi.fn(async () => ({
      data: makeServerTx('srv-tx-default'),
      error: null,
      status: 201,
    })),
    updateTransaction: vi.fn(async (id) => ({
      data: makeServerTx(id),
      error: null,
      status: 200,
    })),
    deleteTransaction: vi.fn(async () => ({
      data: null,
      error: null,
      status: 204,
    })),
    createBudget: vi.fn(async () => ({
      data: makeServerBudget('srv-budget-default'),
      error: null,
      status: 201,
    })),
    updateBudget: vi.fn(async (id) => ({
      data: makeServerBudget(id),
      error: null,
      status: 200,
    })),
    deleteBudget: vi.fn(async () => ({
      data: null,
      error: null,
      status: 204,
    })),
    updateProfile: vi.fn(async () => ({
      data: null,
      error: 'Not implemented',
      status: 400,
    })),
    ...overrides,
  };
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

describe('Gate 2 Empirical Challenger Probes', () => {
  const originalBroadcastChannel = globalThis.BroadcastChannel;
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

  beforeEach(() => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
  });

  afterEach(() => {
    globalThis.BroadcastChannel = originalBroadcastChannel;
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
    delete (globalThis as unknown as Record<string, unknown>).clients;
    URL.createObjectURL = originalCreateObjectUrl;
    URL.revokeObjectURL = originalRevokeObjectUrl;
  });

  describe('1. Concurrency & Lease Contention + Stale Syncing Recovery', () => {
    it('prevents concurrent flushOutbox with distinct owners from double-executing while one is in-flight', async () => {
      await enqueueMutation({
        clientMutationId: 'mut-conc-1',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'create',
        entityId: 'temp-conc-1',
        tempId: 'temp-conc-1',
        payload: { amount: 100 },
      });

      let resolveCreate!: () => void;
      let notifyCreateStarted!: () => void;
      const createStarted = new Promise<void>((resolve) => {
        notifyCreateStarted = resolve;
      });

      const transport = makeMockTransport({
        createTransaction: vi.fn(
          () =>
            new Promise((res) => {
              notifyCreateStarted();
              resolveCreate = () =>
                res({
                  data: makeServerTx('srv-conc-1', { amount: 100 }),
                  error: null,
                  status: 201,
                });
            }),
        ),
      });

      const firstPromise = flushOutbox({
        ownerId: 'sw-sync',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      await createStarted;

      const secondResult = await flushOutbox({
        ownerId: 'client-sync',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });
      expect(secondResult.skippedDueToLock).toBe(true);
      expect(secondResult.syncedCount).toBe(0);

      resolveCreate();
      const firstResult = await firstPromise;
      expect(firstResult.skippedDueToLock).toBe(false);
      expect(firstResult.syncedCount).toBe(1);
      expect(transport.createTransaction).toHaveBeenCalledTimes(1);
    });

    it('BUG: concurrent flushOutbox calls sharing the same ownerId (e.g. default or two tabs using "client-sync") bypass lease lock and violate FIFO tempId->serverId ordering', async () => {
      const tempId = 'temp-same-owner';
      await putCachedTransaction(
        makeCachedTx({ id: tempId, amount: 100, _syncStatus: 'pending_create' }),
      );
      await enqueueMutation({
        clientMutationId: 'mut-so-create',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'create',
        entityId: tempId,
        tempId,
        payload: { amount: 100 },
      });
      await enqueueMutation({
        clientMutationId: 'mut-so-update',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'update',
        entityId: tempId,
        tempId,
        payload: { amount: 200 },
      });

      const updatedIds: string[] = [];
      let releaseCreate!: () => void;
      const createGate = new Promise<void>((r) => {
        releaseCreate = r;
      });

      const transport = makeMockTransport({
        createTransaction: vi.fn(async () => {
          await createGate;
          return {
            data: makeServerTx('srv-same-owner', { amount: 100 }),
            error: null,
            status: 201,
          };
        }),
        updateTransaction: vi.fn(async (id) => {
          updatedIds.push(id);
          return {
            data: makeServerTx(id, { amount: 200 }),
            error: null,
            status: 200,
          };
        }),
      });

      const flushA = flushOutbox({
        ownerId: 'client-sync',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      // Give flushA a moment to acquire lease & claim mut-so-create
      await new Promise((r) => setTimeout(r, 15));

      const flushB = flushOutbox({
        ownerId: 'client-sync',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      await new Promise((r) => setTimeout(r, 15));
      releaseCreate();

      const [resA, resB] = await Promise.all([flushA, flushB]);

      // One of the two concurrent callers MUST be skipped due to lock so update never runs with tempId before create finishes
      expect(resA.skippedDueToLock || resB.skippedDueToLock).toBe(true);
      expect(updatedIds).toEqual(['srv-same-owner']);
    });

    it('recovers stale syncing mutations after TTL expiry in strict FIFO order', async () => {
      const tempId = 'temp-stale-chain';
      await putCachedTransaction(
        makeCachedTx({ id: tempId, amount: 100, _syncStatus: 'pending_create' }),
      );
      const createEnq = await enqueueMutation({
        clientMutationId: 'mut-stale-1',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'create',
        entityId: tempId,
        tempId,
        payload: { amount: 100 },
      });
      await enqueueMutation({
        clientMutationId: 'mut-stale-2',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'update',
        entityId: tempId,
        tempId,
        payload: { amount: 350 },
      });

      // Simulate crashed worker leaving mut-stale-1 in 'syncing' beyond TTL and an expired syncLock
      const staleMut: OutboxMutation = {
        ...createEnq.mutation!,
        status: 'syncing',
        updatedAt: Date.now() - 10_000,
      };
      await putRecord(IDB_STORES.outbox, staleMut);
      await acquireSyncLease('crashed-sw', 1);
      await new Promise((r) => setTimeout(r, 15));

      const callOrder: string[] = [];
      const transport = makeMockTransport({
        createTransaction: vi.fn(async () => {
          callOrder.push('create');
          return {
            data: makeServerTx('srv-recovered-1', { amount: 100 }),
            error: null,
            status: 201,
          };
        }),
        updateTransaction: vi.fn(async (id) => {
          callOrder.push(`update:${id}`);
          return {
            data: makeServerTx(id, { amount: 350 }),
            error: null,
            status: 200,
          };
        }),
      });

      const res = await flushOutbox({
        ownerId: 'recovery-worker',
        userId: USER_ID,
        leaseTtlMs: 5000,
        authSession: makeAuthSession(),
        transport,
      });

      expect(res.skippedDueToLock).toBe(false);
      expect(res.syncedCount).toBe(2);
      expect(callOrder).toEqual(['create', 'update:srv-recovered-1']);
      expect(await listUserOutbox(USER_ID)).toEqual([]);
      expect((await getCachedTransaction('srv-recovered-1'))?.amount).toBe(350);
    });
  });

  describe('2. Outbox Chains & Permanent Failure Rollback', () => {
    it('create(tempId) -> update(tempId) -> update(tempId) -> delete(tempId) offline cancels entire chain locally with zero server calls', async () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      const created = await createTransaction(USER_ID, {
        amount: 100,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Step 1',
      });
      const tempId = created.data!.id;

      await updateTransaction(USER_ID, tempId, {
        amount: 200,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Step 2',
      });
      await updateTransaction(USER_ID, tempId, {
        amount: 300,
        type: 'expense',
        category: 'Transport',
        transactionDate: '2026-05-15',
        note: 'Step 3',
      });
      expect(await listUserOutbox(USER_ID)).toHaveLength(3);

      await deleteTransaction(USER_ID, tempId);

      expect(await listUserOutbox(USER_ID)).toEqual([]);
      expect(await getCachedTransaction(tempId)).toBeUndefined();
      expect(await listCachedTransactions(USER_ID)).toEqual([]);

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
      const transport = makeMockTransport();
      const flushRes = await flushOutbox({
        ownerId: 'chain-cancel',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      expect(flushRes.syncedCount).toBe(0);
      expect(transport.createTransaction).not.toHaveBeenCalled();
      expect(transport.updateTransaction).not.toHaveBeenCalled();
      expect(transport.deleteTransaction).not.toHaveBeenCalled();
    });

    it('BUG: create(tempId) -> update(tempId) where server create returns serverId and update fails permanently (403/409) resurrects ghost tempId from previousSnapshot alongside serverId', async () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      const created = await createTransaction(USER_ID, {
        amount: 100,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Initial valid tx',
      });
      const tempId = created.data!.id;

      await updateTransaction(USER_ID, tempId, {
        amount: 999,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Rejected update',
      });

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      const transport = makeMockTransport({
        createTransaction: vi.fn(async () => ({
          data: makeServerTx('srv-created-403', { amount: 100, note: 'Initial valid tx' }),
          error: null,
          status: 201,
        })),
        updateTransaction: vi.fn(async () => ({
          data: null,
          error: 'RLS update rejected',
          status: 403,
          code: '42501',
        })),
      });

      const res = await flushOutbox({
        ownerId: 'chain-rollback-tx',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      expect(res.syncedCount).toBe(1);
      expect(res.failedCount).toBe(1);
      expect(await listUserOutbox(USER_ID)).toEqual([]);

      // tempId must NOT be resurrected in IndexedDB; only srv-created-403 with initial amount 100 should exist!
      expect(await getCachedTransaction(tempId)).toBeUndefined();
      const visible = await listCachedTransactions(USER_ID);
      expect(visible).toHaveLength(1);
      expect(visible[0].id).toBe('srv-created-403');
      expect(visible[0].amount).toBe(100);
      expect(visible[0]._syncStatus).toBe('synced');
    });

    it('BUG: createBudget(tempId) -> updateBudget(tempId) where server create returns serverId and update fails permanently (409) resurrects ghost tempId from previousSnapshot', async () => {
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      const created = await createBudget(USER_ID, {
        category: 'Food',
        monthlyLimit: 4000,
        month: '2026-05-01',
      });
      const tempId = created.data!.id;

      await updateBudget(USER_ID, tempId, {
        category: 'Food',
        monthlyLimit: 9000,
      });

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);

      const transport = makeMockTransport({
        createBudget: vi.fn(async () => ({
          data: makeServerBudget('srv-budget-409', { category: 'Food', monthlyLimit: 4000 }),
          error: null,
          status: 201,
        })),
        updateBudget: vi.fn(async () => ({
          data: null,
          error: 'duplicate key value violates unique constraint',
          status: 409,
          code: '23505',
        })),
      });

      const res = await flushOutbox({
        ownerId: 'chain-rollback-budget',
        userId: USER_ID,
        authSession: makeAuthSession(),
        transport,
      });

      expect(res.syncedCount).toBe(1);
      expect(res.failedCount).toBe(1);
      expect(await getCachedBudget(tempId)).toBeUndefined();
      const visible = await listCachedBudgetsByMonth(USER_ID, '2026-05-01');
      expect(visible).toHaveLength(1);
      expect(visible[0].id).toBe('srv-budget-409');
      expect(visible[0].monthlyLimit).toBe(4000);
    });
  });

  describe('3. queryCachedTransactions Boundary & Edge Cases', () => {
    beforeEach(async () => {
      await putCachedTransaction(
        makeCachedTx({
          id: 'tx-zero',
          amount: 0,
          category: 'Other',
          note: 'Free sample',
          transactionDate: '2026-05-01',
        }),
      );
      await putCachedTransaction(
        makeCachedTx({
          id: 'tx-special',
          amount: 250,
          category: 'Food',
          note: '100% organic (fresh) cafe, downtown',
          transactionDate: '2026-05-02',
        }),
      );
      await putCachedTransaction(
        makeCachedTx({
          id: 'tx-regex',
          amount: 500,
          category: 'Shopping',
          note: 'Item [a-z]+ $10 ^test',
          transactionDate: '2026-05-03',
        }),
      );
    });

    it('handles empty/whitespace search, special PostgREST/regex characters, negative/invalid amounts, and boundary pagination without throwing', async () => {
      const emptySearch = await queryCachedTransactions(
        USER_ID,
        makeFilters({ search: '   ' }),
        1,
        10,
      );
      expect(emptySearch.totalCount).toBe(3);

      const onlySpecial = await queryCachedTransactions(
        USER_ID,
        makeFilters({ search: '%_,()' }),
        1,
        10,
      );
      expect(onlySpecial.totalCount).toBe(3);

      const regexChars = await queryCachedTransactions(
        USER_ID,
        makeFilters({ search: '[a-z]+' }),
        1,
        10,
      );
      expect(regexChars.items.map((t) => t.id)).toEqual(['tx-regex']);

      const negativeAndInvalidBounds = await queryCachedTransactions(
        USER_ID,
        makeFilters({ minAmount: '-100', maxAmount: 'not-a-number' }),
        1,
        10,
      );
      expect(negativeAndInvalidBounds.totalCount).toBe(3);

      const invertedBounds = await queryCachedTransactions(
        USER_ID,
        makeFilters({ minAmount: '400', maxAmount: '100' }),
        1,
        10,
      );
      expect(invertedBounds.totalCount).toBe(0);
      expect(invertedBounds.items).toEqual([]);

      const pageZero = await queryCachedTransactions(USER_ID, makeFilters(), 0, 2);
      expect(pageZero.page).toBe(1);
      expect(pageZero.items).toHaveLength(2);

      const pagePastEnd = await queryCachedTransactions(USER_ID, makeFilters(), 99, 2);
      expect(pagePastEnd.page).toBe(99);
      expect(pagePastEnd.totalCount).toBe(3);
      expect(pagePastEnd.items).toEqual([]);
    });

    it('handles numeric search "0" without crashing (parity with transactionService numericCandidate > 0)', async () => {
      const zeroSearch = await queryCachedTransactions(
        USER_ID,
        makeFilters({ search: '0' }),
        1,
        10,
      );
      // Matches transactions whose note/category includes "0" (tx-special "100%", tx-regex "$10");
      // matches transactionService.ts numericCandidate > 0 semantics without throwing.
      expect(zeroSearch.items.map((t) => t.id)).toEqual(['tx-regex', 'tx-special']);
    });

    it('BUG: NaN page/pageSize in queryCachedTransactions propagates NaN into slice() and returns empty items despite totalCount > 0', async () => {
      const nanPage = await queryCachedTransactions(
        USER_ID,
        makeFilters(),
        Number.NaN,
        10,
      );
      expect(nanPage.page).toBe(1);
      expect(nanPage.items).toHaveLength(3);
    });
  });

  describe('4. backgroundFetchService Edge Cases', () => {
    it('saveCachedArchive returns false gracefully when record or cache entries are missing', async () => {
      const { cacheStorage, stores } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);

      // Missing download record
      expect(await saveCachedArchive('does-not-exist')).toBe(false);

      // Completed record pointing to missing cache entry
      await putDownloadRecord({
        id: 'missing-cache-entry',
        userId: USER_ID,
        title: 'Missing cache',
        filename: 'missing.json',
        mimeType: 'application/json',
        cacheKeys: ['/__spendwise_downloads__/missing-cache-entry/0'],
        status: 'completed',
        mode: 'offline_snapshot',
        downloadedBytes: 100,
        totalBytes: 100,
        createdAt: 1000,
        completedAt: 1001,
        error: null,
      });
      expect(await saveCachedArchive('missing-cache-entry')).toBe(false);

      // 2-part record where part 1 exists but part 2 is missing
      await putDownloadRecord({
        id: 'partial-cache-entry',
        userId: USER_ID,
        title: 'Partial cache',
        filename: 'partial.json',
        mimeType: 'application/json',
        cacheKeys: [
          '/__spendwise_downloads__/partial-cache-entry/0',
          '/__spendwise_downloads__/partial-cache-entry/1',
        ],
        status: 'completed',
        mode: 'background_fetch',
        downloadedBytes: 100,
        totalBytes: 100,
        createdAt: 1000,
        completedAt: 1001,
        error: null,
      });
      const cache = await cacheStorage.open(CACHE_NAMES.downloads);
      await cache.put(
        '/__spendwise_downloads__/partial-cache-entry/0',
        new Response('[]', { status: 200 }),
      );
      expect(stores.get(CACHE_NAMES.downloads)?.size).toBe(1);
      expect(await saveCachedArchive('partial-cache-entry')).toBe(false);
    });

    it('saveCachedArchive correctly handles 2-part PostgREST merge vs 1-part pre-assembled snapshot', async () => {
      const { cacheStorage } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);

      const downloadedTexts: string[] = [];
      const OriginalBlob = globalThis.Blob;
      vi.stubGlobal(
        'Blob',
        class MockBlob extends OriginalBlob {
          constructor(parts?: BlobPart[], options?: BlobPropertyBag) {
            super(parts, options);
            downloadedTexts.push(parts?.map((p) => String(p)).join('') ?? '');
          }
        },
      );
      URL.createObjectURL = vi.fn(() => 'blob:mock');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

      const cache = await cacheStorage.open(CACHE_NAMES.downloads);

      // 2-part PostgREST merge
      await putDownloadRecord({
        id: 'two-part',
        userId: USER_ID,
        title: 'Two part',
        filename: 'two-part.json',
        mimeType: 'application/json',
        cacheKeys: [
          '/__spendwise_downloads__/two-part/0',
          '/__spendwise_downloads__/two-part/1',
        ],
        status: 'completed',
        mode: 'background_fetch',
        downloadedBytes: 50,
        totalBytes: 50,
        createdAt: 1000,
        completedAt: 2000,
        error: null,
      });
      await cache.put(
        '/__spendwise_downloads__/two-part/0',
        new Response(JSON.stringify([{ id: 'tx-part' }]), { status: 200 }),
      );
      await cache.put(
        '/__spendwise_downloads__/two-part/1',
        new Response(JSON.stringify([{ id: 'b-part' }]), { status: 200 }),
      );

      expect(await saveCachedArchive('two-part')).toBe(true);
      const mergedPayload = JSON.parse(downloadedTexts[0]) as {
        userId: string;
        transactions: Array<{ id: string }>;
        budgets: Array<{ id: string }>;
      };
      expect(mergedPayload.userId).toBe(USER_ID);
      expect(mergedPayload.transactions).toEqual([{ id: 'tx-part' }]);
      expect(mergedPayload.budgets).toEqual([{ id: 'b-part' }]);

      // 1-part snapshot
      await putDownloadRecord({
        id: 'one-part',
        userId: USER_ID,
        title: 'One part',
        filename: 'one-part.json',
        mimeType: 'application/json',
        cacheKeys: ['/__spendwise_downloads__/one-part/0'],
        status: 'completed',
        mode: 'offline_snapshot',
        downloadedBytes: 50,
        totalBytes: 50,
        createdAt: 1000,
        completedAt: 2000,
        error: null,
      });
      await cache.put(
        '/__spendwise_downloads__/one-part/0',
        new Response(
          JSON.stringify({
            exportedAt: '2026-05-14T00:00:00.000Z',
            userId: USER_ID,
            transactions: [{ id: 'tx-snap' }],
            budgets: [{ id: 'b-snap' }],
          }),
          { status: 200 },
        ),
      );

      expect(await saveCachedArchive('one-part')).toBe(true);
      const snapPayload = JSON.parse(downloadedTexts[1]) as {
        transactions: Array<{ id: string }>;
        budgets: Array<{ id: string }>;
      };
      expect(snapPayload.transactions).toEqual([{ id: 'tx-snap' }]);
      expect(snapPayload.budgets).toEqual([{ id: 'b-snap' }]);
    });

    it('startBackgroundArchiveFetch falls back to fallback_fetch when online and backgroundFetch.fetch rejects with NotAllowedError', async () => {
      const { cacheStorage } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);
      vi.stubGlobal('BackgroundFetchManager', function BackgroundFetchManager() {});
      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
      URL.createObjectURL = vi.fn(() => 'blob:mock');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

      Object.defineProperty(window.navigator, 'serviceWorker', {
        configurable: true,
        value: {
          getRegistration: vi.fn(async () => ({
            backgroundFetch: {
              fetch: vi.fn(async () => {
                throw new DOMException('Permission denied', 'NotAllowedError');
              }),
            },
          })),
        },
      });

      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL) => {
          const url = typeof input === 'string' ? input : input.toString();
          if (url.includes('/transactions')) {
            return new Response(JSON.stringify([{ id: 'tx-online-fb' }]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify([{ id: 'b-online-fb' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );

      const record = await startBackgroundArchiveFetch(USER_ID, {
        requests: [
          'https://test-project.supabase.co/rest/v1/transactions',
          'https://test-project.supabase.co/rest/v1/budgets',
        ],
      });

      expect(record.status).toBe('completed');
      expect(record.mode).toBe('fallback_fetch');
      expect(record.cacheKeys).toHaveLength(1);
    });
  });

  describe('5. swHandlers, periodicSync, AuthContext & PreferencesContext Edge Cases', () => {
    it('swHandlers falls back to self.clients.matchAll() postMessage when BroadcastChannel is missing', async () => {
      vi.stubGlobal('BroadcastChannel', undefined);
      const clientPostMessage = vi.fn();
      const matchAllMock = vi.fn(async () => [{ postMessage: clientPostMessage }]);
      vi.stubGlobal('clients', { matchAll: matchAllMock });

      await setSyncMeta(SYNC_META_KEYS.authSession, makeAuthSession());
      await putCachedTransaction(
        makeCachedTx({ id: 'temp-bc-1', _syncStatus: 'pending_create' }),
      );
      await enqueueMutation({
        clientMutationId: 'mut-bc-1',
        userId: USER_ID,
        entityType: 'transaction',
        operation: 'create',
        entityId: 'temp-bc-1',
        tempId: 'temp-bc-1',
        payload: { amount: 100 },
      });

      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify([
              {
                id: 'srv-bc-1',
                user_id: USER_ID,
                amount: 100,
                type: 'expense',
                category: 'Food',
                transaction_date: '2026-05-14',
                note: null,
                created_at: '2026-05-14T10:00:00.000Z',
                updated_at: '2026-05-14T10:00:00.000Z',
              },
            ]),
            { status: 201 },
          ),
        ),
      );

      await handleSyncEvent({ tag: BACKGROUND_SYNC_TAG } as SyncEvent);
      expect(matchAllMock).toHaveBeenCalledWith({
        type: 'window',
        includeUncontrolled: true,
      });
      expect(clientPostMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'SYNC_COMPLETED',
          syncedCount: 1,
          failedCount: 0,
        }),
      );

      // Also verify periodicSync & backgroundFetch fail/abort/success fallback
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('[]', { status: 200 })),
      );
      await handlePeriodicSyncEvent({ tag: PERIODIC_SYNC_TAG } as PeriodicSyncEvent);
      expect(clientPostMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'PERIODIC_SYNC_COMPLETED' }),
      );

      const { cacheStorage } = createMemoryCacheStorage();
      vi.stubGlobal('caches', cacheStorage);
      await handleBackgroundFetchSuccess({
        registration: {
          id: 'bf-bc-1',
          downloadTotal: 10,
          matchAll: async () => [
            { responseReady: Promise.resolve(new Response('[]', { status: 200 })) },
          ],
        },
        updateUI: vi.fn(async () => undefined),
      } as unknown as BackgroundFetchUpdateUIEvent);
      expect(clientPostMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'BACKGROUND_FETCH_SUCCESS', id: 'bf-bc-1' }),
      );

      await handleBackgroundFetchFail({
        registration: { id: 'bf-bc-fail', failureReason: 'bad' },
      } as unknown as BackgroundFetchUpdateUIEvent);
      expect(clientPostMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'BACKGROUND_FETCH_FAIL', id: 'bf-bc-fail' }),
      );

      await handleBackgroundFetchAbort({
        registration: { id: 'bf-bc-abort' },
      } as unknown as BackgroundFetchEvent);
      expect(clientPostMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'BACKGROUND_FETCH_ABORT', id: 'bf-bc-abort' }),
      );
    });

    it('registerPeriodicSync catches TypeError from permissions.query and still registers successfully', async () => {
      const registerMock = vi.fn(async () => undefined);
      Object.defineProperty(window.navigator, 'serviceWorker', {
        configurable: true,
        value: {
          getRegistration: vi.fn(async () => ({
            periodicSync: { register: registerMock },
          })),
        },
      });
      Object.defineProperty(window.navigator, 'permissions', {
        configurable: true,
        value: {
          query: vi.fn(async () => {
            throw new TypeError("Invalid PermissionName 'periodic-background-sync'");
          }),
        },
      });

      const status = await registerPeriodicSync();
      expect(status).toBe('registered');
      expect(registerMock).toHaveBeenCalledWith(
        PERIODIC_SYNC_TAG,
        expect.objectContaining({ minInterval: expect.any(Number) }),
      );
    });

    it('BUG: AuthContext offline reload race — onAuthStateChange sets isLoading=false before restoreOfflineSession finishes, causing ProtectedRoute to redirect to /login', async () => {
      vi.resetModules();
      (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

      await setSyncMeta(SYNC_META_KEYS.lastUserSnapshot, {
        userId: USER_ID,
        email: 'offline@example.com',
        fullName: 'Offline User',
        avatarUrl: null,
        cachedAt: Date.now(),
      });
      const cachedProfile: UserProfile = {
        id: USER_ID,
        email: 'offline@example.com',
        fullName: 'Offline User',
        avatarUrl: null,
        defaultCurrency: 'USD',
        dateFormat: 'yyyy-MM-dd',
        themePreference: 'light',
        showBudgetOverview: true,
        showRecentTransactions: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };
      await markProfileSynced(cachedProfile);

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      vi.doMock('@/lib/supabase', () => ({
        isSupabaseConfigured: true,
        supabase: {
          auth: {
            getSession: vi.fn(async () => ({
              data: { session: null },
              error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' },
            })),
            onAuthStateChange: vi.fn(
              (cb: (event: string, session: null) => void) => {
                // Simulate Supabase JS v2 firing INITIAL_SESSION immediately on next microtask
                queueMicrotask(() => cb('INITIAL_SESSION', null));
                return { data: { subscription: { unsubscribe: vi.fn() } } };
              },
            ),
          },
          from: vi.fn(),
        },
      }));

      const { AuthProvider } = await import('@/contexts/AuthContext');
      const { ProtectedRoute } = await import('@/components/auth/ProtectedRoute');

      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);

      await act(async () => {
        root.render(
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/dashboard'] },
            React.createElement(
              AuthProvider,
              null,
              React.createElement(
                Routes,
                null,
                React.createElement(Route, {
                  path: '/login',
                  element: React.createElement('div', { 'data-testid': 'login-page' }, 'Login'),
                }),
                React.createElement(
                  Route,
                  { element: React.createElement(ProtectedRoute) },
                  React.createElement(Route, {
                    path: '/dashboard',
                    element: React.createElement('div', { 'data-testid': 'dashboard-page' }, 'Dashboard'),
                  }),
                ),
              ),
            ),
          ),
        );
      });

      // Wait for all async IDB restore promises to settle
      await act(async () => {
        await new Promise((r) => setTimeout(r, 50));
      });

      const dashboardEl = container.querySelector('[data-testid="dashboard-page"]');
      const loginEl = container.querySelector('[data-testid="login-page"]');
      expect(loginEl).toBeNull();
      expect(dashboardEl).not.toBeNull();

      await act(async () => {
        root.unmount();
      });
      container.remove();
      delete (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
      vi.doUnmock('@/lib/supabase');
    });

    it('PreferencesContext recovers from corrupted localStorage and keeps offline savePreferences across refreshProfile', async () => {
      vi.resetModules();
      (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
      localStorage.setItem('spendwise-preferences', '{corrupted-json');

      const cachedProfile: UserProfile = {
        id: USER_ID,
        email: 'prefs@example.com',
        fullName: 'Prefs User',
        avatarUrl: null,
        defaultCurrency: 'INR',
        dateFormat: 'MMM d, yyyy',
        themePreference: 'light',
        showBudgetOverview: true,
        showRecentTransactions: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };
      await markProfileSynced(cachedProfile);
      await setSyncMeta(SYNC_META_KEYS.lastUserSnapshot, {
        userId: USER_ID,
        email: 'prefs@example.com',
        fullName: 'Prefs User',
        avatarUrl: null,
        cachedAt: Date.now(),
      });

      vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);

      vi.doMock('@/lib/supabase', () => ({
        isSupabaseConfigured: true,
        supabase: {
          auth: {
            getSession: vi.fn(async () => ({
              data: {
                session: {
                  access_token: 'offline-tok',
                  user: { id: USER_ID, email: 'prefs@example.com', user_metadata: {} },
                },
              },
              error: null,
            })),
            onAuthStateChange: vi.fn(() => ({
              data: { subscription: { unsubscribe: vi.fn() } },
            })),
          },
          from: vi.fn(),
        },
      }));

      const { AuthProvider } = await import('@/contexts/AuthContext');
      const { ThemeProvider } = await import('@/contexts/ThemeContext');
      const { PreferencesProvider } = await import('@/contexts/PreferencesContext');
      const { usePreferences } = await import('@/hooks/usePreferences');

      let latestCurrency = '';
      let saveFn!: (next: {
        defaultCurrency: 'USD';
        dateFormat: 'yyyy-MM-dd';
        themePreference: 'light';
        showBudgetOverview: boolean;
        showRecentTransactions: boolean;
      }) => Promise<{ error: string | null }>;

      function ProbeConsumer() {
        const { preferences, savePreferences } = usePreferences();
        latestCurrency = preferences.defaultCurrency;
        saveFn = savePreferences as typeof saveFn;
        return React.createElement('div', null, preferences.defaultCurrency);
      }

      const container = document.createElement('div');
      document.body.appendChild(container);
      const root = createRoot(container);

      await act(async () => {
        root.render(
          React.createElement(
            AuthProvider,
            null,
            React.createElement(
              ThemeProvider,
              null,
              React.createElement(
                PreferencesProvider,
                null,
                React.createElement(ProbeConsumer),
              ),
            ),
          ),
        );
      });

      await act(async () => {
        await new Promise((r) => setTimeout(r, 40));
      });
      expect(latestCurrency).toBe('INR');

      await act(async () => {
        const res = await saveFn({
          defaultCurrency: 'USD',
          dateFormat: 'yyyy-MM-dd',
          themePreference: 'light',
          showBudgetOverview: false,
          showRecentTransactions: true,
        });
        expect(res.error).toBeNull();
      });

      await act(async () => {
        await new Promise((r) => setTimeout(r, 30));
      });
      expect(latestCurrency).toBe('USD');
      expect(JSON.parse(localStorage.getItem('spendwise-preferences') ?? '{}').defaultCurrency).toBe('USD');

      await act(async () => {
        root.unmount();
      });
      container.remove();
      delete (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
      vi.doUnmock('@/lib/supabase');
    });
  });
});
