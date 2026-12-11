import {
  deleteCachedBudget,
  getCachedBudget,
  hasDuplicateBudgetCategory,
  listCachedBudgetsByMonth,
  putCachedBudget,
  upsertServerBudgets,
} from '@/lib/idb/budgetStore';
import { enqueueMutation } from '@/lib/idb/outboxStore';
import { triggerBackgroundSync } from '@/lib/pwa/swRegistration';
import { supabase } from '@/lib/supabase';
import { isNetworkError } from '@/services/transactionService';
import type { ApiResult, Budget, BudgetInput } from '@/types';
import type { CachedBudget } from '@/types/pwa';
import {
  notifyOutboxEnqueued,
  notifySyncStatusChanged,
  requestOutboxSync,
} from '@/utils/events';

interface BudgetRow {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number | string;
  month: string;
  created_at: string;
  updated_at: string;
}

const BUDGET_COLUMNS =
  'id, user_id, category, monthly_limit, month, created_at, updated_at';

const DUPLICATE_BUDGET_ERROR =
  'A budget for this category already exists for the selected month.';

function isNavigatorOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function mapBudgetRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    monthlyLimit: Number(row.monthly_limit),
    month: row.month,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetches all budgets for the authenticated user for a given month (`YYYY-MM-01`),
 * merging server rows with pending local mutations and falling back to IndexedDB offline.
 */
export async function listBudgetsByMonth(
  userId: string,
  monthFirstDay: string,
): Promise<ApiResult<Budget[]>> {
  if (!supabase || !isNavigatorOnline()) {
    const cached = await listCachedBudgetsByMonth(userId, monthFirstDay);
    return { data: cached, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('budgets')
      .select(BUDGET_COLUMNS)
      .eq('user_id', userId)
      .eq('month', monthFirstDay)
      .order('category', { ascending: true });

    if (error) {
      if (isNetworkError(error)) {
        const cached = await listCachedBudgetsByMonth(userId, monthFirstDay);
        return { data: cached, error: null };
      }
      return { data: null, error: error.message };
    }

    const rows = (data ?? []) as BudgetRow[];
    await upsertServerBudgets(userId, monthFirstDay, rows.map(mapBudgetRow));

    const merged = await listCachedBudgetsByMonth(userId, monthFirstDay);
    return { data: merged, error: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await listCachedBudgetsByMonth(userId, monthFirstDay);
      return { data: cached, error: null };
    }
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load budgets.',
    };
  }
}

/**
 * Optimistically creates a monthly category budget in IndexedDB and queues an outbox mutation.
 */
export async function createBudget(
  userId: string,
  input: BudgetInput,
): Promise<ApiResult<Budget>> {
  const isDuplicate = await hasDuplicateBudgetCategory(
    userId,
    input.month,
    input.category,
  );
  if (isDuplicate) {
    return { data: null, error: DUPLICATE_BUDGET_ERROR };
  }

  const clientMutationId = globalThis.crypto.randomUUID();
  const tempId = `temp-${globalThis.crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  const now = Date.now();

  const optimisticBudget: CachedBudget = {
    id: tempId,
    userId,
    category: input.category,
    monthlyLimit: Number(input.monthlyLimit),
    month: input.month,
    createdAt: nowIso,
    updatedAt: nowIso,
    _syncStatus: 'pending_create',
    _clientMutationId: clientMutationId,
    _localUpdatedAt: now,
  };

  await putCachedBudget(optimisticBudget);
  await enqueueMutation({
    clientMutationId,
    userId,
    entityType: 'budget',
    operation: 'create',
    entityId: tempId,
    tempId,
    payload: {
      user_id: userId,
      category: input.category,
      monthly_limit: Number(input.monthlyLimit),
      month: input.month,
    },
    previousSnapshot: null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: optimisticBudget, error: null };
}

/**
 * Optimistically updates an existing budget in IndexedDB and queues an outbox mutation.
 */
export async function updateBudget(
  userId: string,
  budgetId: string,
  input: Pick<BudgetInput, 'category' | 'monthlyLimit'>,
): Promise<ApiResult<Budget>> {
  const existing = await getCachedBudget(budgetId);
  if (existing) {
    const isDuplicate = await hasDuplicateBudgetCategory(
      userId,
      existing.month,
      input.category,
      budgetId,
    );
    if (isDuplicate) {
      return { data: null, error: DUPLICATE_BUDGET_ERROR };
    }
  }

  const clientMutationId = globalThis.crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const now = Date.now();

  const nextSyncStatus =
    existing?._syncStatus === 'pending_create'
      ? 'pending_create'
      : 'pending_update';

  const updatedBudget: CachedBudget = {
    id: budgetId,
    userId,
    category: input.category,
    monthlyLimit: Number(input.monthlyLimit),
    month: existing?.month ?? `${nowIso.slice(0, 7)}-01`,
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
    _syncStatus: nextSyncStatus,
    _clientMutationId: clientMutationId,
    _localUpdatedAt: now,
  };

  await putCachedBudget(updatedBudget);
  await enqueueMutation({
    clientMutationId,
    userId,
    entityType: 'budget',
    operation: 'update',
    entityId: budgetId,
    tempId: budgetId.startsWith('temp-') ? budgetId : undefined,
    payload: {
      category: input.category,
      monthly_limit: Number(input.monthlyLimit),
    },
    previousSnapshot: existing
      ? ({ ...existing } as unknown as Record<string, unknown>)
      : null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: updatedBudget, error: null };
}

/**
 * Optimistically deletes a budget in IndexedDB (or cancels local unsynced create)
 * and queues an outbox mutation when needed.
 */
export async function deleteBudget(
  userId: string,
  budgetId: string,
): Promise<ApiResult<null>> {
  const existing = await getCachedBudget(budgetId);

  const { cancelledLocally } = await enqueueMutation({
    userId,
    entityType: 'budget',
    operation: 'delete',
    entityId: budgetId,
    tempId: budgetId.startsWith('temp-') ? budgetId : undefined,
    payload: {},
    previousSnapshot: existing
      ? ({ ...existing } as unknown as Record<string, unknown>)
      : null,
  });

  if (cancelledLocally) {
    await deleteCachedBudget(budgetId);
  } else if (existing) {
    await putCachedBudget({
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
