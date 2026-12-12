import { describe, expect, it } from 'vitest';
import {
  hasDuplicateBudgetCategory,
  listCachedBudgetsByMonth,
  putCachedBudget,
  upsertServerBudgets,
} from '@/lib/idb/budgetStore';
import {
  clearUserOfflineData,
  getAllRecords,
  getSyncMeta,
  openDb,
  putRecord,
  setSyncMeta,
} from '@/lib/idb/db';
import {
  deleteDownloadRecord,
  getDownloadRecord,
  listUserDownloads,
  putDownloadRecord,
  updateDownloadRecord,
} from '@/lib/idb/downloadsStore';
import { getCachedProfile, upsertCachedProfile } from '@/lib/idb/profileStore';
import { IDB_NAME, IDB_STORES, IDB_VERSION, SYNC_META_KEYS } from '@/lib/idb/schema';
import {
  getCachedTransaction,
  listCachedTransactions,
  putCachedTransaction,
  queryCachedTransactions,
  upsertServerTransactions,
} from '@/lib/idb/transactionStore';
import type { Budget, Transaction, TransactionFiltersState, UserProfile } from '@/types';
import type {
  BackgroundFetchRecord,
  CachedBudget,
  CachedProfile,
  CachedTransaction,
  IdMappingRecord,
  OutboxMutation,
} from '@/types/pwa';

const USER_A = 'user-a-111';
const USER_B = 'user-b-222';

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: overrides.id ?? 'tx-1',
    userId: overrides.userId ?? USER_A,
    amount: overrides.amount ?? 100,
    type: overrides.type ?? 'expense',
    category: overrides.category ?? 'Food',
    transactionDate: overrides.transactionDate ?? '2026-05-10',
    note: overrides.note === undefined ? 'Lunch' : overrides.note,
    createdAt: overrides.createdAt ?? '2026-05-10T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-05-10T10:00:00.000Z',
  };
}

function makeCachedTx(overrides: Partial<CachedTransaction> = {}): CachedTransaction {
  return {
    ...makeTx(overrides),
    _syncStatus: overrides._syncStatus ?? 'synced',
    _clientMutationId: overrides._clientMutationId,
    _localUpdatedAt: overrides._localUpdatedAt ?? Date.now(),
  };
}

function makeBudget(overrides: Partial<Budget> = {}): Budget {
  return {
    id: overrides.id ?? 'budget-1',
    userId: overrides.userId ?? USER_A,
    category: overrides.category ?? 'Food',
    monthlyLimit: overrides.monthlyLimit ?? 5000,
    month: overrides.month ?? '2026-05-01',
    createdAt: overrides.createdAt ?? '2026-05-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-05-01T00:00:00.000Z',
  };
}

function makeCachedBudget(overrides: Partial<CachedBudget> = {}): CachedBudget {
  return {
    ...makeBudget(overrides),
    _syncStatus: overrides._syncStatus ?? 'synced',
    _clientMutationId: overrides._clientMutationId,
    _localUpdatedAt: overrides._localUpdatedAt ?? Date.now(),
  };
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: overrides.id ?? USER_A,
    email: overrides.email ?? 'usera@example.com',
    fullName: overrides.fullName === undefined ? 'User A' : overrides.fullName,
    avatarUrl: overrides.avatarUrl === undefined ? null : overrides.avatarUrl,
    defaultCurrency: overrides.defaultCurrency ?? 'INR',
    dateFormat: overrides.dateFormat ?? 'MMM d, yyyy',
    themePreference: overrides.themePreference ?? 'system',
    showBudgetOverview: overrides.showBudgetOverview ?? true,
    showRecentTransactions: overrides.showRecentTransactions ?? true,
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-01-01T00:00:00.000Z',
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

describe('IndexedDB schema & store helpers', () => {
  it('creates spendwise-offline-db v1 with all 7 object stores and indexes', async () => {
    const db = await openDb();

    expect(db.name).toBe(IDB_NAME);
    expect(db.version).toBe(IDB_VERSION);

    const storeNames = Array.from(db.objectStoreNames).sort();
    expect(storeNames).toEqual([
      IDB_STORES.budgets,
      IDB_STORES.downloads,
      IDB_STORES.idMappings,
      IDB_STORES.outbox,
      IDB_STORES.profiles,
      IDB_STORES.syncMeta,
      IDB_STORES.transactions,
    ].sort());

    const tx = db.transaction(storeNames, 'readonly');

    const transactionsStore = tx.objectStore(IDB_STORES.transactions);
    expect(transactionsStore.keyPath).toBe('id');
    expect(Array.from(transactionsStore.indexNames).sort()).toEqual([
      'by_userId',
      'by_user_date',
    ]);

    const budgetsStore = tx.objectStore(IDB_STORES.budgets);
    expect(budgetsStore.keyPath).toBe('id');
    expect(Array.from(budgetsStore.indexNames).sort()).toEqual([
      'by_userId',
      'by_user_month',
    ]);

    const profilesStore = tx.objectStore(IDB_STORES.profiles);
    expect(profilesStore.keyPath).toBe('id');
    expect(Array.from(profilesStore.indexNames)).toEqual([]);

    const outboxStore = tx.objectStore(IDB_STORES.outbox);
    expect(outboxStore.keyPath).toBe('clientMutationId');
    expect(Array.from(outboxStore.indexNames).sort()).toEqual([
      'by_createdAt',
      'by_status',
      'by_userId',
    ]);

    const idMappingsStore = tx.objectStore(IDB_STORES.idMappings);
    expect(idMappingsStore.keyPath).toBe('tempId');
    expect(Array.from(idMappingsStore.indexNames)).toEqual(['by_userId']);

    const syncMetaStore = tx.objectStore(IDB_STORES.syncMeta);
    expect(syncMetaStore.keyPath).toBe('key');
    expect(Array.from(syncMetaStore.indexNames)).toEqual([]);

    const downloadsStore = tx.objectStore(IDB_STORES.downloads);
    expect(downloadsStore.keyPath).toBe('id');
    expect(Array.from(downloadsStore.indexNames)).toEqual(['by_userId']);
  });

  it('upsertServerTransactions preserves pending_* mutations and propagates server deletions only when replaceUserCache is true', async () => {
    await putCachedTransaction(
      makeCachedTx({ id: 'temp-create', amount: 250, _syncStatus: 'pending_create' }),
    );
    await putCachedTransaction(
      makeCachedTx({
        id: 'tx-update',
        amount: 999,
        note: 'Local edited note',
        _syncStatus: 'pending_update',
      }),
    );
    await putCachedTransaction(
      makeCachedTx({
        id: 'tx-delete',
        amount: 300,
        _syncStatus: 'pending_delete',
      }),
    );
    await putCachedTransaction(
      makeCachedTx({ id: 'tx-synced-keep', amount: 120, _syncStatus: 'synced' }),
    );
    await putCachedTransaction(
      makeCachedTx({ id: 'tx-synced-deleted-on-server', amount: 80, _syncStatus: 'synced' }),
    );
    await putCachedTransaction(
      makeCachedTx({
        id: 'tx-other-user',
        userId: USER_B,
        amount: 700,
        _syncStatus: 'synced',
      }),
    );

    const serverRows: Transaction[] = [
      makeTx({ id: 'tx-update', amount: 111, note: 'Stale server note' }),
      makeTx({ id: 'tx-delete', amount: 300, note: 'Still on server' }),
      makeTx({ id: 'tx-synced-keep', amount: 150, note: 'Updated from server' }),
      makeTx({ id: 'tx-new-server', amount: 420, note: 'New from server' }),
    ];

    // Non-replacing upsert keeps synced records not in this subset
    await upsertServerTransactions(USER_A, [serverRows[2]], { replaceUserCache: false });
    expect(await getCachedTransaction('tx-synced-deleted-on-server')).toBeDefined();

    // Authoritative replaceUserCache: true removes synced items missing from serverRows
    await upsertServerTransactions(USER_A, serverRows, { replaceUserCache: true });

    const pendingCreate = await getCachedTransaction('temp-create');
    expect(pendingCreate?._syncStatus).toBe('pending_create');
    expect(pendingCreate?.amount).toBe(250);

    const pendingUpdate = await getCachedTransaction('tx-update');
    expect(pendingUpdate?._syncStatus).toBe('pending_update');
    expect(pendingUpdate?.amount).toBe(999);
    expect(pendingUpdate?.note).toBe('Local edited note');

    const pendingDelete = await getCachedTransaction('tx-delete');
    expect(pendingDelete?._syncStatus).toBe('pending_delete');

    const syncedKeep = await getCachedTransaction('tx-synced-keep');
    expect(syncedKeep?._syncStatus).toBe('synced');
    expect(syncedKeep?.amount).toBe(150);

    const newServer = await getCachedTransaction('tx-new-server');
    expect(newServer?._syncStatus).toBe('synced');
    expect(newServer?.amount).toBe(420);

    expect(await getCachedTransaction('tx-synced-deleted-on-server')).toBeUndefined();
    expect(await getCachedTransaction('tx-other-user')).toBeDefined();
  });

  it('upsertServerBudgets preserves pending_* mutations and propagates server deletions within month scope', async () => {
    const monthMay = '2026-05-01';
    const monthJune = '2026-06-01';

    await putCachedBudget(
      makeCachedBudget({
        id: 'temp-budget',
        category: 'Travel',
        monthlyLimit: 3000,
        month: monthMay,
        _syncStatus: 'pending_create',
      }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'budget-update',
        category: 'Food',
        monthlyLimit: 8888,
        month: monthMay,
        _syncStatus: 'pending_update',
      }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'budget-delete',
        category: 'Entertainment',
        monthlyLimit: 1500,
        month: monthMay,
        _syncStatus: 'pending_delete',
      }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'budget-deleted-on-server',
        category: 'Shopping',
        monthlyLimit: 2000,
        month: monthMay,
        _syncStatus: 'synced',
      }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'budget-other-month',
        category: 'Food',
        monthlyLimit: 4000,
        month: monthJune,
        _syncStatus: 'synced',
      }),
    );

    const serverMayBudgets: Budget[] = [
      makeBudget({ id: 'budget-update', category: 'Food', monthlyLimit: 5000, month: monthMay }),
      makeBudget({
        id: 'budget-delete',
        category: 'Entertainment',
        monthlyLimit: 1500,
        month: monthMay,
      }),
      makeBudget({
        id: 'budget-server-new',
        category: 'Utilities',
        monthlyLimit: 2500,
        month: monthMay,
      }),
    ];

    await upsertServerBudgets(USER_A, monthMay, serverMayBudgets);

    const mayVisible = await listCachedBudgetsByMonth(USER_A, monthMay);
    expect(mayVisible.map((b) => b.id).sort()).toEqual([
      'budget-server-new',
      'budget-update',
      'temp-budget',
    ]);
    expect(mayVisible.find((b) => b.id === 'budget-update')?.monthlyLimit).toBe(8888);

    const juneVisible = await listCachedBudgetsByMonth(USER_A, monthJune);
    expect(juneVisible).toHaveLength(1);
    expect(juneVisible[0].id).toBe('budget-other-month');
  });

  it('upsertCachedProfile preserves pending_update local profile and updates synced profile', async () => {
    const serverProfile = makeProfile({ fullName: 'Server Name', defaultCurrency: 'USD' });
    const first = await upsertCachedProfile(serverProfile);
    expect(first._syncStatus).toBe('synced');
    expect(first.fullName).toBe('Server Name');

    const pendingLocal: CachedProfile = {
      ...serverProfile,
      fullName: 'Offline Edited Name',
      defaultCurrency: 'EUR',
      _syncStatus: 'pending_update',
      _localUpdatedAt: Date.now(),
    };
    await putRecord(IDB_STORES.profiles, pendingLocal);

    const afterUpsert = await upsertCachedProfile(
      makeProfile({ fullName: 'New Server Name', defaultCurrency: 'GBP' }),
    );
    expect(afterUpsert._syncStatus).toBe('pending_update');
    expect(afterUpsert.fullName).toBe('Offline Edited Name');
    expect(afterUpsert.defaultCurrency).toBe('EUR');

    const stored = await getCachedProfile(USER_A);
    expect(stored?.fullName).toBe('Offline Edited Name');
  });

  it('queryCachedTransactions handles filter, search, sort, pagination, and pending_delete exclusion', async () => {
    const fixtures: CachedTransaction[] = [
      makeCachedTx({
        id: 't1',
        amount: 450,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-05',
        note: 'Morning coffee',
        createdAt: '2026-05-05T08:00:00.000Z',
      }),
      makeCachedTx({
        id: 't2',
        amount: 1200,
        type: 'expense',
        category: 'Transport',
        transactionDate: '2026-05-12',
        note: 'Cab ride',
        createdAt: '2026-05-12T09:00:00.000Z',
      }),
      makeCachedTx({
        id: 't3',
        amount: 300,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-15',
        note: 'Bakery snacks',
        createdAt: '2026-05-15T12:00:00.000Z',
      }),
      makeCachedTx({
        id: 't4',
        amount: 5000,
        type: 'income',
        category: 'Salary',
        transactionDate: '2026-05-01',
        note: 'Bonus payout',
        createdAt: '2026-05-01T10:00:00.000Z',
      }),
      makeCachedTx({
        id: 't5',
        amount: 900,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-18',
        note: 'Dinner party',
        createdAt: '2026-05-18T20:00:00.000Z',
      }),
      makeCachedTx({
        id: 't6-deleted',
        amount: 999,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-20',
        note: 'Deleted coffee',
        _syncStatus: 'pending_delete',
      }),
      makeCachedTx({
        id: 't7-other-user',
        userId: USER_B,
        amount: 450,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-11',
        note: 'Other user coffee',
      }),
    ];

    for (const item of fixtures) {
      await putCachedTransaction(item);
    }

    // Excludes pending_delete and other user
    const allVisible = await listCachedTransactions(USER_A);
    expect(allVisible.map((t) => t.id)).toEqual(['t5', 't3', 't2', 't1', 't4']);

    // Filter by type, category, date range, min/max amount
    const filtered = await queryCachedTransactions(
      USER_A,
      makeFilters({
        type: 'expense',
        category: 'Food',
        startDate: '2026-05-04',
        endDate: '2026-05-16',
        minAmount: '300',
        maxAmount: '500',
        sortBy: 'oldest',
      }),
      1,
      10,
    );
    expect(filtered.totalCount).toBe(2);
    expect(filtered.items.map((t) => t.id)).toEqual(['t1', 't3']);

    // Search by note
    const searchNote = await queryCachedTransactions(
      USER_A,
      makeFilters({ search: 'coffee' }),
      1,
      10,
    );
    expect(searchNote.items.map((t) => t.id)).toEqual(['t1']);

    // Search by category
    const searchCategory = await queryCachedTransactions(
      USER_A,
      makeFilters({ search: 'trans' }),
      1,
      10,
    );
    expect(searchCategory.items.map((t) => t.id)).toEqual(['t2']);

    // Search by exact amount
    const searchAmount = await queryCachedTransactions(
      USER_A,
      makeFilters({ search: '1200' }),
      1,
      10,
    );
    expect(searchAmount.items.map((t) => t.id)).toEqual(['t2']);

    // Sort highest_amount & lowest_amount + pagination
    const highestPage1 = await queryCachedTransactions(
      USER_A,
      makeFilters({ sortBy: 'highest_amount' }),
      1,
      2,
    );
    expect(highestPage1.totalCount).toBe(5);
    expect(highestPage1.page).toBe(1);
    expect(highestPage1.pageSize).toBe(2);
    expect(highestPage1.items.map((t) => t.id)).toEqual(['t4', 't2']);

    const highestPage2 = await queryCachedTransactions(
      USER_A,
      makeFilters({ sortBy: 'highest_amount' }),
      2,
      2,
    );
    expect(highestPage2.items.map((t) => t.id)).toEqual(['t5', 't1']);

    const lowest = await queryCachedTransactions(
      USER_A,
      makeFilters({ sortBy: 'lowest_amount' }),
      1,
      5,
    );
    expect(lowest.items.map((t) => t.id)).toEqual(['t3', 't1', 't5', 't2', 't4']);
  });

  it('hasDuplicateBudgetCategory detects duplicates while excluding pending_delete and excludeBudgetId', async () => {
    const month = '2026-05-01';
    await putCachedBudget(
      makeCachedBudget({ id: 'b-food', category: 'Food', month, _syncStatus: 'synced' }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'b-travel-del',
        category: 'Travel',
        month,
        _syncStatus: 'pending_delete',
      }),
    );
    await putCachedBudget(
      makeCachedBudget({
        id: 'b-other-user',
        userId: USER_B,
        category: 'Utilities',
        month,
        _syncStatus: 'synced',
      }),
    );

    expect(await hasDuplicateBudgetCategory(USER_A, month, 'Food')).toBe(true);
    expect(await hasDuplicateBudgetCategory(USER_A, month, 'Food', 'b-food')).toBe(false);
    expect(await hasDuplicateBudgetCategory(USER_A, month, 'Travel')).toBe(false);
    expect(await hasDuplicateBudgetCategory(USER_A, month, 'Utilities')).toBe(false);
    expect(await hasDuplicateBudgetCategory(USER_A, '2026-06-01', 'Food')).toBe(false);
  });

  it('clearUserOfflineData wipes target user stores and syncMeta snapshots while keeping other users intact', async () => {
    await putCachedTransaction(makeCachedTx({ id: 'tx-a', userId: USER_A }));
    await putCachedTransaction(makeCachedTx({ id: 'tx-b', userId: USER_B }));

    await putCachedBudget(makeCachedBudget({ id: 'b-a', userId: USER_A }));
    await putCachedBudget(makeCachedBudget({ id: 'b-b', userId: USER_B }));

    await upsertCachedProfile(makeProfile({ id: USER_A }));
    await upsertCachedProfile(makeProfile({ id: USER_B, email: 'userb@example.com' }));

    const outboxA: OutboxMutation = {
      clientMutationId: 'mut-a',
      userId: USER_A,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-a',
      tempId: 'temp-a',
      payload: {},
      status: 'pending',
      attempts: 0,
      lastError: null,
      createdAt: 1,
      updatedAt: 1,
    };
    const outboxB: OutboxMutation = { ...outboxA, clientMutationId: 'mut-b', userId: USER_B, entityId: 'temp-b', tempId: 'temp-b' };
    await putRecord(IDB_STORES.outbox, outboxA);
    await putRecord(IDB_STORES.outbox, outboxB);

    const mapA: IdMappingRecord = {
      tempId: 'temp-a',
      serverId: 'srv-a',
      entityType: 'transaction',
      userId: USER_A,
      createdAt: 1,
    };
    const mapB: IdMappingRecord = { ...mapA, tempId: 'temp-b', serverId: 'srv-b', userId: USER_B };
    await putRecord(IDB_STORES.idMappings, mapA);
    await putRecord(IDB_STORES.idMappings, mapB);

    const dlA: BackgroundFetchRecord = {
      id: 'dl-a',
      userId: USER_A,
      title: 'Archive A',
      filename: 'a.json',
      mimeType: 'application/json',
      cacheKeys: [],
      status: 'completed',
      mode: 'offline_snapshot',
      downloadedBytes: 100,
      totalBytes: 100,
      createdAt: 10,
      completedAt: 20,
      error: null,
    };
    const dlB: BackgroundFetchRecord = { ...dlA, id: 'dl-b', userId: USER_B };
    await putDownloadRecord(dlA);
    await putDownloadRecord(dlB);

    await setSyncMeta(SYNC_META_KEYS.authSession, { userId: USER_A, accessToken: 'tok' });
    await setSyncMeta(SYNC_META_KEYS.lastUserSnapshot, { userId: USER_A });
    await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, 12345);
    await setSyncMeta(SYNC_META_KEYS.lastSyncedAt, 12345);
    await setSyncMeta(SYNC_META_KEYS.syncLock, { ownerId: 'tab-1', acquiredAt: 1, expiresAt: 99999 });

    await clearUserOfflineData(USER_A);

    expect(await getCachedTransaction('tx-a')).toBeUndefined();
    expect(await getCachedTransaction('tx-b')).toBeDefined();

    expect(await listCachedBudgetsByMonth(USER_A, '2026-05-01')).toEqual([]);
    expect(await listCachedBudgetsByMonth(USER_B, '2026-05-01')).toHaveLength(1);

    expect(await getCachedProfile(USER_A)).toBeNull();
    expect(await getCachedProfile(USER_B)).not.toBeNull();

    const remainingOutbox = await getAllRecords<OutboxMutation>(IDB_STORES.outbox);
    expect(remainingOutbox.map((m) => m.userId)).toEqual([USER_B]);

    const remainingMappings = await getAllRecords<IdMappingRecord>(IDB_STORES.idMappings);
    expect(remainingMappings.map((m) => m.userId)).toEqual([USER_B]);

    expect(await listUserDownloads(USER_A)).toEqual([]);
    expect(await listUserDownloads(USER_B)).toHaveLength(1);

    expect(await getSyncMeta(SYNC_META_KEYS.authSession)).toBeNull();
    expect(await getSyncMeta(SYNC_META_KEYS.lastUserSnapshot)).toBeNull();
    expect(await getSyncMeta(SYNC_META_KEYS.lastPeriodicSync)).toBeNull();
    expect(await getSyncMeta(SYNC_META_KEYS.lastSyncedAt)).toBeNull();
    expect(await getSyncMeta(SYNC_META_KEYS.syncLock)).toBeNull();
  });

  it('downloadsStore supports put, get, user-scoped list, update, and delete', async () => {
    const rec1: BackgroundFetchRecord = {
      id: 'dl-1',
      userId: USER_A,
      title: 'Archive 1',
      filename: 'archive-1.json',
      mimeType: 'application/json',
      cacheKeys: [],
      status: 'in_progress',
      mode: 'background_fetch',
      downloadedBytes: 0,
      totalBytes: 1024,
      createdAt: 1000,
      completedAt: null,
      error: null,
    };
    const rec2: BackgroundFetchRecord = {
      ...rec1,
      id: 'dl-2',
      filename: 'archive-2.json',
      status: 'completed',
      downloadedBytes: 512,
      createdAt: 2000,
      completedAt: 2500,
    };
    const recOther: BackgroundFetchRecord = {
      ...rec1,
      id: 'dl-other',
      userId: USER_B,
      createdAt: 3000,
    };

    await putDownloadRecord(rec1);
    await putDownloadRecord(rec2);
    await putDownloadRecord(recOther);

    const fetched = await getDownloadRecord('dl-1');
    expect(fetched?.status).toBe('in_progress');
    expect(await getDownloadRecord('does-not-exist')).toBeNull();

    const userAList = await listUserDownloads(USER_A);
    expect(userAList.map((r) => r.id)).toEqual(['dl-2', 'dl-1']);

    const updated = await updateDownloadRecord('dl-1', {
      status: 'completed',
      downloadedBytes: 1024,
      cacheKeys: ['/__spendwise_downloads__/dl-1/0'],
      completedAt: 1500,
    });
    expect(updated?.status).toBe('completed');
    expect(updated?.downloadedBytes).toBe(1024);
    expect((await getDownloadRecord('dl-1'))?.cacheKeys).toEqual([
      '/__spendwise_downloads__/dl-1/0',
    ]);

    expect(await updateDownloadRecord('missing-id', { status: 'failed' })).toBeNull();

    await deleteDownloadRecord('dl-1');
    expect(await getDownloadRecord('dl-1')).toBeNull();
    expect((await listUserDownloads(USER_A)).map((r) => r.id)).toEqual(['dl-2']);
  });
});
