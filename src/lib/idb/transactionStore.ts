import type {
  PaginatedResult,
  Transaction,
  TransactionFiltersState,
} from '@/types';
import type { CachedTransaction, RecordSyncStatus } from '@/types/pwa';
import {
  deleteRecord,
  getAllByIndex,
  getRecord,
  openDb,
  putRecord,
  transactionDone,
} from './db';
import { IDB_STORES } from './schema';

const PENDING_STATUSES = new Set<RecordSyncStatus>([
  'pending_create',
  'pending_update',
  'pending_delete',
]);

export function isPendingSyncStatus(status?: RecordSyncStatus): boolean {
  return status !== undefined && PENDING_STATUSES.has(status);
}

function toCachedSynced(tx: Transaction, now: number): CachedTransaction {
  return {
    id: tx.id,
    userId: tx.userId,
    amount: Number(tx.amount),
    type: tx.type,
    category: tx.category,
    transactionDate: tx.transactionDate,
    note: tx.note,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
    _syncStatus: 'synced',
    _localUpdatedAt: now,
  };
}

function compareStringsDesc(a: string, b: string): number {
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

function compareStringsAsc(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function sortCachedTransactions(
  items: CachedTransaction[],
  sortBy: TransactionFiltersState['sortBy'] = 'newest',
): CachedTransaction[] {
  const copy = [...items];
  copy.sort((a, b) => {
    switch (sortBy) {
      case 'oldest': {
        const dateCmp = compareStringsAsc(a.transactionDate, b.transactionDate);
        if (dateCmp !== 0) return dateCmp;
        return compareStringsAsc(a.createdAt, b.createdAt);
      }
      case 'highest_amount': {
        if (b.amount !== a.amount) return b.amount - a.amount;
        const dateCmp = compareStringsDesc(a.transactionDate, b.transactionDate);
        if (dateCmp !== 0) return dateCmp;
        return compareStringsDesc(a.createdAt, b.createdAt);
      }
      case 'lowest_amount': {
        if (a.amount !== b.amount) return a.amount - b.amount;
        const dateCmp = compareStringsDesc(a.transactionDate, b.transactionDate);
        if (dateCmp !== 0) return dateCmp;
        return compareStringsDesc(a.createdAt, b.createdAt);
      }
      case 'newest':
      default: {
        const dateCmp = compareStringsDesc(a.transactionDate, b.transactionDate);
        if (dateCmp !== 0) return dateCmp;
        return compareStringsDesc(a.createdAt, b.createdAt);
      }
    }
  });
  return copy;
}

function parseOptionalAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function matchesTransactionFilters(
  tx: CachedTransaction,
  filters: TransactionFiltersState,
): boolean {
  if (tx._syncStatus === 'pending_delete') return false;
  if (filters.type !== 'all' && tx.type !== filters.type) return false;
  if (filters.category && filters.category !== 'all' && tx.category !== filters.category) {
    return false;
  }
  if (filters.startDate && tx.transactionDate < filters.startDate) return false;
  if (filters.endDate && tx.transactionDate > filters.endDate) return false;

  const minAmount = parseOptionalAmount(filters.minAmount);
  if (minAmount !== null && tx.amount < minAmount) return false;

  const maxAmount = parseOptionalAmount(filters.maxAmount);
  if (maxAmount !== null && tx.amount > maxAmount) return false;

  const trimmedSearch = filters.search.trim();
  if (trimmedSearch) {
    const safeSearch = trimmedSearch.replace(/[%_,()]/g, ' ').trim().toLowerCase();
    const numericCandidate = Number(trimmedSearch);
    const hasTextMatch =
      safeSearch.length > 0 &&
      ((tx.note ?? '').toLowerCase().includes(safeSearch) ||
        tx.category.toLowerCase().includes(safeSearch));
    const hasNumericMatch =
      Number.isFinite(numericCandidate) &&
      numericCandidate > 0 &&
      tx.amount === numericCandidate;

    if (safeSearch.length > 0 || (Number.isFinite(numericCandidate) && numericCandidate > 0)) {
      if (!hasTextMatch && !hasNumericMatch) {
        return false;
      }
    }
  }

  return true;
}

export async function getCachedTransaction(
  id: string,
): Promise<CachedTransaction | undefined> {
  return getRecord<CachedTransaction>(IDB_STORES.transactions, id);
}

export async function putCachedTransaction(tx: CachedTransaction): Promise<void> {
  await putRecord(IDB_STORES.transactions, tx);
}

export async function deleteCachedTransaction(id: string): Promise<void> {
  await deleteRecord(IDB_STORES.transactions, id);
}

export async function listCachedTransactions(
  userId: string,
): Promise<CachedTransaction[]> {
  const all = await getAllByIndex<CachedTransaction>(
    IDB_STORES.transactions,
    'by_userId',
    userId,
  );
  const visible = all.filter((item) => item._syncStatus !== 'pending_delete');
  return sortCachedTransactions(visible, 'newest');
}

export async function filterAndSortCachedTransactions(
  userId: string,
  filters: TransactionFiltersState,
): Promise<CachedTransaction[]> {
  const all = await getAllByIndex<CachedTransaction>(
    IDB_STORES.transactions,
    'by_userId',
    userId,
  );
  const filtered = all.filter((tx) => matchesTransactionFilters(tx, filters));
  return sortCachedTransactions(filtered, filters.sortBy);
}

export async function queryCachedTransactions(
  userId: string,
  filters: TransactionFiltersState,
  page: number,
  pageSize: number,
): Promise<PaginatedResult<CachedTransaction>> {
  const matched = await filterAndSortCachedTransactions(userId, filters);
  const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : 10;
  const from = (safePage - 1) * safePageSize;
  return {
    items: matched.slice(from, from + safePageSize),
    totalCount: matched.length,
    page: safePage,
    pageSize: safePageSize,
  };
}

export interface UpsertTransactionsOptions {
  replaceUserCache?: boolean;
}

/**
 * Merges server transactions into IndexedDB while preserving any local records
 * with pending offline mutations (`pending_create`, `pending_update`, `pending_delete`).
 * When `replaceUserCache` is true (authoritative full-list fetch), synced local records
 * missing from `rows` are removed so server deletions propagate cleanly.
 */
export async function upsertServerTransactions(
  userId: string,
  rows: Transaction[],
  options: UpsertTransactionsOptions = {},
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.transactions, 'readwrite');
  const store = tx.objectStore(IDB_STORES.transactions);
  const getAllReq = store.index('by_userId').getAll(userId);

  getAllReq.onsuccess = () => {
    const existing = (getAllReq.result ?? []) as CachedTransaction[];
    const existingById = new Map<string, CachedTransaction>();
    for (const item of existing) {
      existingById.set(item.id, item);
    }

    const serverIds = new Set<string>();
    const now = Date.now();

    for (const row of rows) {
      serverIds.add(row.id);
      const local = existingById.get(row.id);
      if (local && isPendingSyncStatus(local._syncStatus)) {
        continue;
      }
      store.put(toCachedSynced(row, now));
    }

    if (options.replaceUserCache) {
      for (const item of existing) {
        if (!isPendingSyncStatus(item._syncStatus) && !serverIds.has(item.id)) {
          store.delete(item.id);
        }
      }
    }
  };

  await transactionDone(tx);
}

export async function reconcileServerTransaction(
  tempOrCurrentId: string,
  serverRecord: Transaction,
): Promise<CachedTransaction> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.transactions, 'readwrite');
  const store = tx.objectStore(IDB_STORES.transactions);
  if (tempOrCurrentId !== serverRecord.id) {
    store.delete(tempOrCurrentId);
  }
  const synced = toCachedSynced(serverRecord, Date.now());
  store.put(synced);
  await transactionDone(tx);
  return synced;
}

export async function rollbackCachedTransaction(
  entityId: string,
  previousSnapshot: Record<string, unknown> | null | undefined,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.transactions, 'readwrite');
  const store = tx.objectStore(IDB_STORES.transactions);

  if (!previousSnapshot) {
    store.delete(entityId);
  } else {
    const prev = previousSnapshot as unknown as CachedTransaction;
    if (typeof prev.id === 'string' && prev.id && prev.id !== entityId) {
      store.delete(prev.id);
    }
    store.put({
      ...prev,
      id: entityId,
      _syncStatus: 'synced',
      _clientMutationId: undefined,
      _localUpdatedAt: Date.now(),
    });
  }

  await transactionDone(tx);
}
