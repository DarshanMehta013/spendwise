import type { Budget } from '@/types';
import type { CachedBudget } from '@/types/pwa';
import {
  deleteRecord,
  getAllByIndex,
  getRecord,
  openDb,
  putRecord,
  transactionDone,
} from './db';
import { IDB_STORES } from './schema';
import { isPendingSyncStatus } from './transactionStore';

function toCachedSyncedBudget(budget: Budget, now: number): CachedBudget {
  return {
    id: budget.id,
    userId: budget.userId,
    category: budget.category,
    monthlyLimit: Number(budget.monthlyLimit),
    month: budget.month,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
    _syncStatus: 'synced',
    _localUpdatedAt: now,
  };
}

export async function getCachedBudget(
  id: string,
): Promise<CachedBudget | undefined> {
  return getRecord<CachedBudget>(IDB_STORES.budgets, id);
}

export async function putCachedBudget(budget: CachedBudget): Promise<void> {
  await putRecord(IDB_STORES.budgets, budget);
}

export async function deleteCachedBudget(id: string): Promise<void> {
  await deleteRecord(IDB_STORES.budgets, id);
}

export async function listCachedBudgetsByMonth(
  userId: string,
  monthFirstDay: string,
): Promise<CachedBudget[]> {
  const items = await getAllByIndex<CachedBudget>(
    IDB_STORES.budgets,
    'by_user_month',
    [userId, monthFirstDay],
  );
  return items
    .filter((b) => b._syncStatus !== 'pending_delete')
    .sort((a, b) => a.category.localeCompare(b.category));
}

export async function listAllCachedBudgets(
  userId: string,
): Promise<CachedBudget[]> {
  const items = await getAllByIndex<CachedBudget>(
    IDB_STORES.budgets,
    'by_userId',
    userId,
  );
  return items
    .filter((b) => b._syncStatus !== 'pending_delete')
    .sort((a, b) => {
      if (a.month !== b.month) return a.month > b.month ? -1 : 1;
      return a.category.localeCompare(b.category);
    });
}

export async function hasDuplicateBudgetCategory(
  userId: string,
  monthFirstDay: string,
  category: string,
  excludeBudgetId?: string,
): Promise<boolean> {
  const existing = await listCachedBudgetsByMonth(userId, monthFirstDay);
  return existing.some(
    (b) => b.category === category && b.id !== excludeBudgetId,
  );
}

/**
 * Merges server budgets for `(userId, monthFirstDay)` into IndexedDB while preserving
 * local `pending_create`, `pending_update`, and `pending_delete` items.
 */
export async function upsertServerBudgets(
  userId: string,
  monthFirstDay: string,
  rows: Budget[],
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.budgets, 'readwrite');
  const store = tx.objectStore(IDB_STORES.budgets);
  const getAllReq = store.index('by_user_month').getAll([userId, monthFirstDay]);

  getAllReq.onsuccess = () => {
    const existing = (getAllReq.result ?? []) as CachedBudget[];
    const existingById = new Map<string, CachedBudget>();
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
      store.put(toCachedSyncedBudget(row, now));
    }

    for (const item of existing) {
      if (!isPendingSyncStatus(item._syncStatus) && !serverIds.has(item.id)) {
        store.delete(item.id);
      }
    }
  };

  await transactionDone(tx);
}

export async function reconcileServerBudget(
  tempOrCurrentId: string,
  serverRecord: Budget,
): Promise<CachedBudget> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.budgets, 'readwrite');
  const store = tx.objectStore(IDB_STORES.budgets);
  if (tempOrCurrentId !== serverRecord.id) {
    store.delete(tempOrCurrentId);
  }
  const synced = toCachedSyncedBudget(serverRecord, Date.now());
  store.put(synced);
  await transactionDone(tx);
  return synced;
}

export async function rollbackCachedBudget(
  entityId: string,
  previousSnapshot: Record<string, unknown> | null | undefined,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.budgets, 'readwrite');
  const store = tx.objectStore(IDB_STORES.budgets);

  if (!previousSnapshot) {
    store.delete(entityId);
  } else {
    const prev = previousSnapshot as unknown as CachedBudget;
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
