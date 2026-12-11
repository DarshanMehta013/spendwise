import {
  deleteCachedTransaction,
  filterAndSortCachedTransactions,
  getCachedTransaction,
  listCachedTransactions,
  putCachedTransaction,
  queryCachedTransactions,
  upsertServerTransactions,
} from '@/lib/idb/transactionStore';
import { enqueueMutation } from '@/lib/idb/outboxStore';
import { triggerBackgroundSync } from '@/lib/pwa/swRegistration';
import { supabase } from '@/lib/supabase';
import type {
  ApiResult,
  PaginatedResult,
  Transaction,
  TransactionFiltersState,
  TransactionInput,
  TransactionType,
} from '@/types';
import type { CachedTransaction } from '@/types/pwa';
import {
  notifyOutboxEnqueued,
  notifySyncStatusChanged,
  requestOutboxSync,
} from '@/utils/events';

interface TransactionRow {
  id: string;
  user_id: string;
  amount: number | string;
  type: TransactionType;
  category: string;
  transaction_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

const TRANSACTION_COLUMNS =
  'id, user_id, amount, type, category, transaction_date, note, created_at, updated_at';

function isNavigatorOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  if (!error) return false;
  if (error instanceof TypeError) return true;

  let name = '';
  let message = '';

  if (typeof error === 'string') {
    message = error;
  } else if (typeof error === 'object') {
    const errObj = error as { name?: unknown; message?: unknown; details?: unknown };
    if (typeof errObj.name === 'string') name = errObj.name;
    if (typeof errObj.message === 'string') message = errObj.message;
    if (!message && typeof errObj.details === 'string') message = errObj.details;
  }

  const combined = `${name} ${message}`.toLowerCase();
  return (
    name === 'AuthRetryableFetchError' ||
    combined.includes('failed to fetch') ||
    combined.includes('networkerror') ||
    combined.includes('network request failed') ||
    combined.includes('load failed') ||
    combined.includes('fetch failed') ||
    combined.includes('err_internet_disconnected') ||
    combined.includes('err_network') ||
    combined.includes('network connection was lost') ||
    combined.includes('the internet connection appears to be offline')
  );
}

function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    transactionDate: row.transaction_date,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseOptionalAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function buildFilteredTransactionsQuery(
  userId: string,
  filters: TransactionFiltersState,
  includeExactCount: boolean,
) {
  if (!supabase) return null;

  let query = supabase
    .from('transactions')
    .select(
      TRANSACTION_COLUMNS,
      includeExactCount ? { count: 'exact' } : undefined,
    )
    .eq('user_id', userId);

  if (filters.type !== 'all') {
    query = query.eq('type', filters.type);
  }

  if (filters.category && filters.category !== 'all') {
    query = query.eq('category', filters.category);
  }

  if (filters.startDate) {
    query = query.gte('transaction_date', filters.startDate);
  }

  if (filters.endDate) {
    query = query.lte('transaction_date', filters.endDate);
  }

  const minAmount = parseOptionalAmount(filters.minAmount);
  if (minAmount !== null) {
    query = query.gte('amount', minAmount);
  }

  const maxAmount = parseOptionalAmount(filters.maxAmount);
  if (maxAmount !== null) {
    query = query.lte('amount', maxAmount);
  }

  const trimmedSearch = filters.search.trim();
  if (trimmedSearch) {
    const safeSearch = trimmedSearch.replace(/[%_,()]/g, ' ').trim();
    const numericCandidate = Number(trimmedSearch);
    const orClauses: string[] = [];

    if (safeSearch) {
      orClauses.push(`note.ilike.%${safeSearch}%`, `category.ilike.%${safeSearch}%`);
    }
    if (Number.isFinite(numericCandidate) && numericCandidate > 0) {
      orClauses.push(`amount.eq.${numericCandidate}`);
    }

    if (orClauses.length > 0) {
      query = query.or(orClauses.join(','));
    }
  }

  switch (filters.sortBy) {
    case 'oldest':
      query = query
        .order('transaction_date', { ascending: true })
        .order('created_at', { ascending: true });
      break;
    case 'highest_amount':
      query = query
        .order('amount', { ascending: false })
        .order('transaction_date', { ascending: false });
      break;
    case 'lowest_amount':
      query = query
        .order('amount', { ascending: true })
        .order('transaction_date', { ascending: false });
      break;
    case 'newest':
    default:
      query = query
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false });
      break;
  }

  return query;
}

export interface ListTransactionsParams {
  userId: string;
  page: number;
  pageSize: number;
  filters: TransactionFiltersState;
}

/**
 * Fetches paginated, filtered, and sorted user-scoped transactions (enforced by RLS),
 * merging server rows with pending IndexedDB mutations and falling back to IndexedDB offline.
 */
export async function listTransactions({
  userId,
  page,
  pageSize,
  filters,
}: ListTransactionsParams): Promise<ApiResult<PaginatedResult<Transaction>>> {
  const baseQuery = buildFilteredTransactionsQuery(userId, filters, true);
  if (!baseQuery || !isNavigatorOnline()) {
    const cached = await queryCachedTransactions(userId, filters, page, pageSize);
    return { data: cached, error: null };
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    const { data, error } = await baseQuery.range(from, to);

    if (error) {
      if (isNetworkError(error)) {
        const cached = await queryCachedTransactions(userId, filters, page, pageSize);
        return { data: cached, error: null };
      }
      return { data: null, error: error.message };
    }

    const rows = (data ?? []) as TransactionRow[];
    await upsertServerTransactions(userId, rows.map(mapTransactionRow), {
      replaceUserCache: false,
    });

    const merged = await queryCachedTransactions(userId, filters, page, pageSize);
    return { data: merged, error: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await queryCachedTransactions(userId, filters, page, pageSize);
      return { data: cached, error: null };
    }
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load transactions.',
    };
  }
}

/**
 * Fetches all matching transactions for the authenticated user for CSV export / summaries,
 * merging with pending local mutations and falling back to IndexedDB offline.
 */
export async function listFilteredTransactionsForExport(
  userId: string,
  filters: TransactionFiltersState,
): Promise<ApiResult<Transaction[]>> {
  const baseQuery = buildFilteredTransactionsQuery(userId, filters, false);
  if (!baseQuery || !isNavigatorOnline()) {
    const cached = await filterAndSortCachedTransactions(userId, filters);
    return { data: cached, error: null };
  }

  try {
    const { data, error } = await baseQuery;

    if (error) {
      if (isNetworkError(error)) {
        const cached = await filterAndSortCachedTransactions(userId, filters);
        return { data: cached, error: null };
      }
      return { data: null, error: error.message };
    }

    const rows = (data ?? []) as TransactionRow[];
    await upsertServerTransactions(userId, rows.map(mapTransactionRow), {
      replaceUserCache: false,
    });

    const merged = await filterAndSortCachedTransactions(userId, filters);
    return { data: merged, error: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await filterAndSortCachedTransactions(userId, filters);
      return { data: cached, error: null };
    }
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load transactions.',
    };
  }
}

/**
 * Fetches all transactions for the authenticated user in a single query
 * for dashboard aggregations and analytics (enforced by RLS),
 * preserving pending local mutations and falling back to IndexedDB offline.
 */
export async function listAllUserTransactions(
  userId: string,
): Promise<ApiResult<Transaction[]>> {
  if (!supabase || !isNavigatorOnline()) {
    const cached = await listCachedTransactions(userId);
    return { data: cached, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('transactions')
      .select(TRANSACTION_COLUMNS)
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (isNetworkError(error)) {
        const cached = await listCachedTransactions(userId);
        return { data: cached, error: null };
      }
      return { data: null, error: error.message };
    }

    const rows = (data ?? []) as TransactionRow[];
    await upsertServerTransactions(userId, rows.map(mapTransactionRow), {
      replaceUserCache: true,
    });

    const merged = await listCachedTransactions(userId);
    return { data: merged, error: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await listCachedTransactions(userId);
      return { data: cached, error: null };
    }
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load transactions.',
    };
  }
}

/**
 * Optimistically inserts a new transaction into IndexedDB and queues an outbox mutation.
 */
export async function createTransaction(
  userId: string,
  input: TransactionInput,
): Promise<ApiResult<Transaction>> {
  const clientMutationId = globalThis.crypto.randomUUID();
  const tempId = `temp-${globalThis.crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  const now = Date.now();

  const optimisticTx: CachedTransaction = {
    id: tempId,
    userId,
    amount: Number(input.amount),
    type: input.type,
    category: input.category,
    transactionDate: input.transactionDate,
    note: input.note,
    createdAt: nowIso,
    updatedAt: nowIso,
    _syncStatus: 'pending_create',
    _clientMutationId: clientMutationId,
    _localUpdatedAt: now,
  };

  await putCachedTransaction(optimisticTx);
  await enqueueMutation({
    clientMutationId,
    userId,
    entityType: 'transaction',
    operation: 'create',
    entityId: tempId,
    tempId,
    payload: {
      user_id: userId,
      amount: Number(input.amount),
      type: input.type,
      category: input.category,
      transaction_date: input.transactionDate,
      note: input.note,
    },
    previousSnapshot: null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: optimisticTx, error: null };
}

/**
 * Optimistically updates an existing transaction in IndexedDB and queues an outbox mutation.
 */
export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: TransactionInput,
): Promise<ApiResult<Transaction>> {
  const existing = await getCachedTransaction(transactionId);
  const clientMutationId = globalThis.crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const now = Date.now();

  const nextSyncStatus =
    existing?._syncStatus === 'pending_create'
      ? 'pending_create'
      : 'pending_update';

  const updatedTx: CachedTransaction = {
    id: transactionId,
    userId,
    amount: Number(input.amount),
    type: input.type,
    category: input.category,
    transactionDate: input.transactionDate,
    note: input.note,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
    _syncStatus: nextSyncStatus,
    _clientMutationId: clientMutationId,
    _localUpdatedAt: now,
  };

  await putCachedTransaction(updatedTx);
  await enqueueMutation({
    clientMutationId,
    userId,
    entityType: 'transaction',
    operation: 'update',
    entityId: transactionId,
    tempId: transactionId.startsWith('temp-') ? transactionId : undefined,
    payload: {
      amount: Number(input.amount),
      type: input.type,
      category: input.category,
      transaction_date: input.transactionDate,
      note: input.note,
    },
    previousSnapshot: existing
      ? ({ ...existing } as unknown as Record<string, unknown>)
      : null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: updatedTx, error: null };
}

/**
 * Optimistically deletes a transaction in IndexedDB (or cancels local unsynced create)
 * and queues an outbox mutation when needed.
 */
export async function deleteTransaction(
  userId: string,
  transactionId: string,
): Promise<ApiResult<null>> {
  const existing = await getCachedTransaction(transactionId);

  const { cancelledLocally } = await enqueueMutation({
    userId,
    entityType: 'transaction',
    operation: 'delete',
    entityId: transactionId,
    tempId: transactionId.startsWith('temp-') ? transactionId : undefined,
    payload: {},
    previousSnapshot: existing
      ? ({ ...existing } as unknown as Record<string, unknown>)
      : null,
  });

  if (cancelledLocally) {
    await deleteCachedTransaction(transactionId);
  } else if (existing) {
    await putCachedTransaction({
      ...existing,
      _syncStatus: 'pending_delete',
      _localUpdatedAt: Date.now(),
    });
  }

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: null, error: null };
}
