import type {
  IdMappingRecord,
  OutboxEntityType,
  OutboxMutation,
  OutboxOperation,
  SyncLockRecord,
  SyncMetaRecord,
} from '@/types/pwa';
import {
  deleteRecord,
  getAllByIndex,
  getAllRecords,
  getRecord,
  openDb,
  putRecord,
  transactionDone,
} from './db';
import { IDB_STORES, SYNC_META_KEYS } from './schema';

export const DEFAULT_SYNC_LEASE_TTL_MS = 30_000;

let lastCreatedAt = 0;

function nextTimestamp(): number {
  const now = Date.now();
  const ts = now > lastCreatedAt ? now : lastCreatedAt + 1;
  lastCreatedAt = ts;
  return ts;
}

export interface EnqueueMutationInput {
  clientMutationId?: string;
  userId: string;
  entityType: OutboxEntityType;
  operation: OutboxOperation;
  entityId: string;
  tempId?: string;
  payload: Record<string, unknown>;
  previousSnapshot?: Record<string, unknown> | null;
}

export interface EnqueueMutationResult {
  mutation: OutboxMutation | null;
  cancelledLocally: boolean;
}

/**
 * Enqueues an offline mutation in strict FIFO order.
 * If a `delete` targets an unsynced `temp-*` record that has a pending `create`
 * in the outbox (not yet mapped to a server ID), cancels both locally with zero HTTP requests.
 */
export async function enqueueMutation(
  input: EnqueueMutationInput,
): Promise<EnqueueMutationResult> {
  const db = await openDb();
  const tx = db.transaction(
    [IDB_STORES.outbox, IDB_STORES.idMappings],
    'readwrite',
  );
  const outboxStore = tx.objectStore(IDB_STORES.outbox);
  const mappingStore = tx.objectStore(IDB_STORES.idMappings);

  const userOutboxReq = outboxStore.index('by_userId').getAll(input.userId);

  let result: EnqueueMutationResult = {
    mutation: null,
    cancelledLocally: false,
  };

  const finalizeEnqueue = (
    existing: OutboxMutation[],
    mapped: IdMappingRecord | undefined,
  ) => {
    if (input.operation === 'delete' && !mapped) {
      const pendingCreate = existing.find(
        (m) =>
          m.operation === 'create' &&
          m.entityType === input.entityType &&
          (m.entityId === input.entityId || m.tempId === input.entityId) &&
          m.status === 'pending',
      );

      if (pendingCreate) {
        for (const item of existing) {
          if (
            item.entityType === input.entityType &&
            (item.entityId === input.entityId || item.tempId === input.entityId)
          ) {
            outboxStore.delete(item.clientMutationId);
          }
        }
        result = { mutation: null, cancelledLocally: true };
        return;
      }
    }

    const now = nextTimestamp();
    const mutation: OutboxMutation = {
      clientMutationId: input.clientMutationId ?? globalThis.crypto.randomUUID(),
      userId: input.userId,
      entityType: input.entityType,
      operation: input.operation,
      entityId: input.entityId,
      tempId: input.tempId,
      payload: input.payload,
      previousSnapshot: input.previousSnapshot ?? null,
      status: 'pending',
      attempts: 0,
      lastError: null,
      createdAt: now,
      updatedAt: now,
    };

    outboxStore.put(mutation);
    result = { mutation, cancelledLocally: false };
  };

  userOutboxReq.onsuccess = () => {
    const existing = (userOutboxReq.result ?? []) as OutboxMutation[];
    if (input.operation === 'delete' && input.entityId.startsWith('temp-')) {
      const mappingReq = mappingStore.get(input.entityId);
      mappingReq.onsuccess = () => {
        finalizeEnqueue(
          existing,
          mappingReq.result as IdMappingRecord | undefined,
        );
      };
      return;
    }

    finalizeEnqueue(existing, undefined);
  };

  await transactionDone(tx);
  return result;
}

export async function listUserOutbox(userId: string): Promise<OutboxMutation[]> {
  const items = await getAllByIndex<OutboxMutation>(
    IDB_STORES.outbox,
    'by_userId',
    userId,
  );
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function listAllOutbox(): Promise<OutboxMutation[]> {
  const items = await getAllRecords<OutboxMutation>(IDB_STORES.outbox);
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function getOutboxCounts(
  userId: string,
): Promise<{ pendingCount: number; failedCount: number; syncingCount: number }> {
  const items = await listUserOutbox(userId);
  let pendingCount = 0;
  let failedCount = 0;
  let syncingCount = 0;

  for (const item of items) {
    if (item.status === 'pending') {
      pendingCount += 1;
    } else if (item.status === 'syncing') {
      pendingCount += 1;
      syncingCount += 1;
    } else if (item.status === 'failed') {
      failedCount += 1;
    }
  }

  return { pendingCount, failedCount, syncingCount };
}

export async function acquireSyncLease(
  ownerId: string,
  ttlMs: number = DEFAULT_SYNC_LEASE_TTL_MS,
): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.syncMeta, 'readwrite');
  const store = tx.objectStore(IDB_STORES.syncMeta);
  const req = store.get(SYNC_META_KEYS.syncLock);

  let acquired = false;

  req.onsuccess = () => {
    const existing = req.result as SyncMetaRecord<SyncLockRecord> | undefined;
    const now = Date.now();
    if (!existing || existing.value.expiresAt <= now) {
      const nextLock: SyncMetaRecord<SyncLockRecord> = {
        key: SYNC_META_KEYS.syncLock,
        value: {
          ownerId,
          acquiredAt: now,
          expiresAt: now + ttlMs,
        },
        updatedAt: now,
      };
      store.put(nextLock);
      acquired = true;
    }
  };

  await transactionDone(tx);
  return acquired;
}

export async function releaseSyncLease(ownerId: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.syncMeta, 'readwrite');
  const store = tx.objectStore(IDB_STORES.syncMeta);
  const req = store.get(SYNC_META_KEYS.syncLock);

  req.onsuccess = () => {
    const existing = req.result as SyncMetaRecord<SyncLockRecord> | undefined;
    if (existing && existing.value.ownerId === ownerId) {
      store.delete(SYNC_META_KEYS.syncLock);
    }
  };

  await transactionDone(tx);
}

/**
 * Recovers stale `syncing` mutations whose lease expired (`updatedAt < now - ttlMs`)
 * back to `pending`, then atomically claims the oldest `pending` mutation.
 */
export async function claimNextPendingMutation(
  userId?: string,
  ttlMs: number = DEFAULT_SYNC_LEASE_TTL_MS,
): Promise<OutboxMutation | null> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.outbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.outbox);
  const req = userId
    ? store.index('by_userId').getAll(userId)
    : store.getAll();

  let claimed: OutboxMutation | null = null;

  req.onsuccess = () => {
    const items = (req.result ?? []) as OutboxMutation[];
    const now = Date.now();
    const staleThreshold = now - ttlMs;

    for (const item of items) {
      if (item.status === 'syncing' && item.updatedAt < staleThreshold) {
        item.status = 'pending';
        item.updatedAt = now;
        store.put(item);
      }
    }

    const pending = items
      .filter((item) => item.status === 'pending')
      .sort((a, b) => a.createdAt - b.createdAt);

    if (pending.length === 0) {
      return;
    }

    const next = {
      ...pending[0],
      status: 'syncing' as const,
      updatedAt: now,
    };
    store.put(next);
    claimed = next;
  };

  await transactionDone(tx);
  return claimed;
}

export async function markMutationSyncing(
  clientMutationId: string,
): Promise<OutboxMutation | null> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.outbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.outbox);
  const req = store.get(clientMutationId);

  let claimed: OutboxMutation | null = null;

  req.onsuccess = () => {
    const existing = req.result as OutboxMutation | undefined;
    if (!existing || existing.status !== 'pending') {
      return;
    }
    const next: OutboxMutation = {
      ...existing,
      status: 'syncing',
      updatedAt: Date.now(),
    };
    store.put(next);
    claimed = next;
  };

  await transactionDone(tx);
  return claimed;
}

export async function markMutationPending(
  clientMutationId: string,
  lastError: string | null = null,
  incrementAttempts = true,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.outbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.outbox);
  const req = store.get(clientMutationId);

  req.onsuccess = () => {
    const existing = req.result as OutboxMutation | undefined;
    if (!existing) return;
    const next: OutboxMutation = {
      ...existing,
      status: 'pending',
      attempts: incrementAttempts ? existing.attempts + 1 : existing.attempts,
      lastError,
      updatedAt: Date.now(),
    };
    store.put(next);
  };

  await transactionDone(tx);
}

export async function markMutationFailed(
  clientMutationId: string,
  lastError: string,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.outbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.outbox);
  const req = store.get(clientMutationId);

  req.onsuccess = () => {
    const existing = req.result as OutboxMutation | undefined;
    if (!existing) return;
    const next: OutboxMutation = {
      ...existing,
      status: 'failed',
      attempts: existing.attempts + 1,
      lastError,
      updatedAt: Date.now(),
    };
    store.put(next);
  };

  await transactionDone(tx);
}

export async function deleteOutboxMutation(
  clientMutationId: string,
): Promise<void> {
  await deleteRecord(IDB_STORES.outbox, clientMutationId);
}

export async function saveIdMapping(mapping: IdMappingRecord): Promise<void> {
  await putRecord(IDB_STORES.idMappings, mapping);
}

export async function getIdMapping(
  tempId: string,
): Promise<IdMappingRecord | null> {
  const record = await getRecord<IdMappingRecord>(IDB_STORES.idMappings, tempId);
  return record ?? null;
}

export async function resolveEntityId(entityId: string): Promise<string> {
  if (!entityId.startsWith('temp-')) {
    return entityId;
  }
  const mapping = await getIdMapping(entityId);
  return mapping ? mapping.serverId : entityId;
}

export async function rewriteOutboxTempId(
  tempId: string,
  serverId: string,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.outbox, 'readwrite');
  const store = tx.objectStore(IDB_STORES.outbox);
  const req = store.getAll();

  req.onsuccess = () => {
    const items = (req.result ?? []) as OutboxMutation[];
    const now = Date.now();
    for (const item of items) {
      const hasMatchingSnapshotId =
        item.previousSnapshot !== null &&
        item.previousSnapshot !== undefined &&
        item.previousSnapshot.id === tempId;

      if (
        item.entityId === tempId ||
        item.tempId === tempId ||
        hasMatchingSnapshotId
      ) {
        store.put({
          ...item,
          entityId: item.entityId === tempId ? serverId : item.entityId,
          tempId: item.tempId === tempId ? undefined : item.tempId,
          previousSnapshot:
            hasMatchingSnapshotId && item.previousSnapshot
              ? { ...item.previousSnapshot, id: serverId }
              : item.previousSnapshot,
          updatedAt: now,
        });
      }
    }
  };

  await transactionDone(tx);
}
