import { describe, expect, it, vi } from 'vitest';
import { getCachedBudget, putCachedBudget } from '@/lib/idb/budgetStore';
import { getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import {
  acquireSyncLease,
  claimNextPendingMutation,
  enqueueMutation,
  getIdMapping,
  listUserOutbox,
  releaseSyncLease,
  resolveEntityId,
  saveIdMapping,
} from '@/lib/idb/outboxStore';
import {
  BACKGROUND_SYNC_TAG,
  IDB_STORES,
  SYNC_META_KEYS,
} from '@/lib/idb/schema';
import { getCachedTransaction, putCachedTransaction } from '@/lib/idb/transactionStore';
import { putRecord } from '@/lib/idb/db';
import { flushOutbox, type SyncTransport } from '@/lib/pwa/syncEngine';
import { handleSyncEvent } from '@/sw/swHandlers';
import type { Budget, Transaction } from '@/types';
import type {
  CachedBudget,
  CachedTransaction,
  OutboxMutation,
  StoredAuthSession,
} from '@/types/pwa';

const USER_ID = 'user-sync-123';

function makeAuthSession(): StoredAuthSession {
  return {
    supabaseUrl: 'https://test-project.supabase.co',
    anonKey: 'test-anon-key',
    accessToken: 'valid-jwt-token',
    userId: USER_ID,
    email: 'sync@example.com',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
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

describe('Sync Queue, FIFO Replay, Lease & Error Classification', () => {
  it('replays outbox mutations in strict FIFO order and reconciles tempId -> serverId', async () => {
    const callOrder: string[] = [];

    await putCachedTransaction({
      id: 'temp-1',
      userId: USER_ID,
      amount: 100,
      type: 'expense',
      category: 'Food',
      transactionDate: '2026-05-14',
      note: 'First',
      createdAt: '2026-05-14T10:00:00.000Z',
      updatedAt: '2026-05-14T10:00:00.000Z',
      _syncStatus: 'pending_create',
      _localUpdatedAt: 1000,
    });
    await putCachedBudget({
      id: 'temp-b1',
      userId: USER_ID,
      category: 'Food',
      monthlyLimit: 4000,
      month: '2026-05-01',
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
      _syncStatus: 'pending_create',
      _localUpdatedAt: 1000,
    });
    await putCachedTransaction({
      id: 'srv-tx-existing',
      userId: USER_ID,
      amount: 200,
      type: 'expense',
      category: 'Transport',
      transactionDate: '2026-05-10',
      note: 'Old',
      createdAt: '2026-05-10T10:00:00.000Z',
      updatedAt: '2026-05-10T10:00:00.000Z',
      _syncStatus: 'pending_update',
      _localUpdatedAt: 1000,
    });

    await enqueueMutation({
      clientMutationId: 'mut-1',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-1',
      tempId: 'temp-1',
      payload: { amount: 100, note: 'First' },
    });
    await enqueueMutation({
      clientMutationId: 'mut-2',
      userId: USER_ID,
      entityType: 'budget',
      operation: 'create',
      entityId: 'temp-b1',
      tempId: 'temp-b1',
      payload: { category: 'Food', monthly_limit: 4000 },
    });
    await enqueueMutation({
      clientMutationId: 'mut-3',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'update',
      entityId: 'srv-tx-existing',
      payload: { amount: 250, note: 'Updated' },
    });

    const transport = makeMockTransport({
      createTransaction: vi.fn(async () => {
        callOrder.push('createTransaction');
        return { data: makeServerTx('srv-tx-1', { amount: 100 }), error: null, status: 201 };
      }),
      createBudget: vi.fn(async () => {
        callOrder.push('createBudget');
        return { data: makeServerBudget('srv-b-1'), error: null, status: 201 };
      }),
      updateTransaction: vi.fn(async (id) => {
        callOrder.push(`updateTransaction:${id}`);
        return { data: makeServerTx(id, { amount: 250, note: 'Updated' }), error: null, status: 200 };
      }),
    });

    const result = await flushOutbox({
      ownerId: 'tab-1',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport,
    });

    expect(result.skippedDueToLock).toBe(false);
    expect(result.syncedCount).toBe(3);
    expect(result.failedCount).toBe(0);
    expect(callOrder).toEqual([
      'createTransaction',
      'createBudget',
      'updateTransaction:srv-tx-existing',
    ]);

    expect(await listUserOutbox(USER_ID)).toEqual([]);
    expect(await getCachedTransaction('temp-1')).toBeUndefined();
    expect((await getCachedTransaction('srv-tx-1'))?._syncStatus).toBe('synced');
    expect((await getIdMapping('temp-1'))?.serverId).toBe('srv-tx-1');
    expect(await getCachedBudget('temp-b1')).toBeUndefined();
    expect((await getCachedBudget('srv-b-1'))?._syncStatus).toBe('synced');
  });

  it('prevents concurrent double-send via acquireSyncLease & atomic claimNextPendingMutation, and recovers stale syncing items', async () => {
    await enqueueMutation({
      clientMutationId: 'mut-lease-1',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-lease',
      tempId: 'temp-lease',
      payload: { amount: 50 },
    });

    // Lock held by another active owner prevents concurrent flushOutbox
    const heldByOther = await acquireSyncLease('sw-sync', 30_000);
    expect(heldByOther).toBe(true);

    const transport = makeMockTransport();
    const skipped = await flushOutbox({
      ownerId: 'client-sync',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport,
    });
    expect(skipped.skippedDueToLock).toBe(true);
    expect(transport.createTransaction).not.toHaveBeenCalled();

    await releaseSyncLease('sw-sync');

    // Atomic claim transitions pending -> syncing so a second claim gets null
    const firstClaim = await claimNextPendingMutation(USER_ID, 30_000);
    expect(firstClaim?.clientMutationId).toBe('mut-lease-1');
    expect(firstClaim?.status).toBe('syncing');

    const secondClaim = await claimNextPendingMutation(USER_ID, 30_000);
    expect(secondClaim).toBeNull();

    // Simulate stale syncing item whose updatedAt is older than lease TTL
    const staleMutation: OutboxMutation = {
      ...firstClaim!,
      status: 'syncing',
      updatedAt: Date.now() - 60_000,
    };
    await putRecord(IDB_STORES.outbox, staleMutation);

    const recovered = await claimNextPendingMutation(USER_ID, 30_000);
    expect(recovered?.clientMutationId).toBe('mut-lease-1');
    expect(recovered?.status).toBe('syncing');
  });

  it('skips duplicate POST when idMappings already contains tempId -> serverId', async () => {
    await saveIdMapping({
      tempId: 'temp-already-created',
      serverId: 'srv-tx-existing-id',
      entityType: 'transaction',
      userId: USER_ID,
      createdAt: Date.now(),
    });

    await enqueueMutation({
      clientMutationId: 'mut-dup-create',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-already-created',
      tempId: 'temp-already-created',
      payload: { amount: 300 },
    });

    const transport = makeMockTransport();
    const result = await flushOutbox({
      ownerId: 'tab-dup',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport,
    });

    expect(transport.createTransaction).not.toHaveBeenCalled();
    expect(result.syncedCount).toBe(0);
    expect(result.failedCount).toBe(0);
    expect(await listUserOutbox(USER_ID)).toEqual([]);
  });

  it('create(tempId) + update(tempId) offline propagates serverId via rewriteOutboxTempId and resolveEntityId', async () => {
    const tempId = 'temp-chain-1';
    await putCachedTransaction({
      id: tempId,
      userId: USER_ID,
      amount: 100,
      type: 'expense',
      category: 'Food',
      transactionDate: '2026-05-14',
      note: 'Initial',
      createdAt: '2026-05-14T10:00:00.000Z',
      updatedAt: '2026-05-14T10:00:00.000Z',
      _syncStatus: 'pending_create',
      _localUpdatedAt: 1000,
    });

    await enqueueMutation({
      clientMutationId: 'mut-chain-create',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: tempId,
      tempId,
      payload: { amount: 100, note: 'Initial' },
    });

    await enqueueMutation({
      clientMutationId: 'mut-chain-update',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'update',
      entityId: tempId,
      tempId,
      payload: { amount: 225, note: 'Edited offline' },
    });

    const updatedIds: string[] = [];
    const transport = makeMockTransport({
      createTransaction: vi.fn(async () => ({
        data: makeServerTx('srv-chain-99', { amount: 100, note: 'Initial' }),
        error: null,
        status: 201,
      })),
      updateTransaction: vi.fn(async (id, payload) => {
        updatedIds.push(id);
        return {
          data: makeServerTx(id, {
            amount: Number(payload.amount),
            note: String(payload.note),
          }),
          error: null,
          status: 200,
        };
      }),
    });

    const result = await flushOutbox({
      ownerId: 'tab-chain',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport,
    });

    expect(result.syncedCount).toBe(2);
    expect(updatedIds).toEqual(['srv-chain-99']);
    expect(await resolveEntityId(tempId)).toBe('srv-chain-99');
    const reconciled = await getCachedTransaction('srv-chain-99');
    expect(reconciled?.amount).toBe(225);
    expect(reconciled?.note).toBe('Edited offline');
    expect(reconciled?._syncStatus).toBe('synced');
  });

  it('create(tempId) + delete(tempId) offline cancels locally with zero transport calls', async () => {
    const tempId = 'temp-cancel-1';
    await enqueueMutation({
      clientMutationId: 'mut-cancel-create',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: tempId,
      tempId,
      payload: { amount: 75 },
    });

    const delResult = await enqueueMutation({
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'delete',
      entityId: tempId,
      tempId,
      payload: {},
    });

    expect(delResult.cancelledLocally).toBe(true);
    expect(delResult.mutation).toBeNull();
    expect(await listUserOutbox(USER_ID)).toEqual([]);

    const transport = makeMockTransport();
    const flushRes = await flushOutbox({
      ownerId: 'tab-cancel',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport,
    });

    expect(flushRes.syncedCount).toBe(0);
    expect(transport.createTransaction).not.toHaveBeenCalled();
    expect(transport.deleteTransaction).not.toHaveBeenCalled();
  });

  it('classifies transient (5xx/429/network), 401 auth, and permanent 4xx errors with proper retry/rollback', async () => {
    // 1. Transient 503 keeps mutation pending and increments attempts
    await enqueueMutation({
      clientMutationId: 'mut-transient',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-trans',
      tempId: 'temp-trans',
      payload: { amount: 100 },
    });

    const transientResult = await flushOutbox({
      ownerId: 'tab-err-1',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport: makeMockTransport({
        createTransaction: vi.fn(async () => ({
          data: null,
          error: 'Service Unavailable',
          status: 503,
        })),
      }),
    });

    expect(transientResult.transientError).toBe('Service Unavailable');
    expect(transientResult.authRequired).toBe(false);
    expect(transientResult.failedCount).toBe(0);
    let outbox = await listUserOutbox(USER_ID);
    expect(outbox).toHaveLength(1);
    expect(outbox[0].status).toBe('pending');
    expect(outbox[0].attempts).toBe(1);

    // 2. 401 Unauthorized sets authRequired: true and keeps mutation pending without incrementing attempts
    const authResult = await flushOutbox({
      ownerId: 'tab-err-2',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport: makeMockTransport({
        createTransaction: vi.fn(async () => ({
          data: null,
          error: 'JWT expired',
          status: 401,
        })),
      }),
    });

    expect(authResult.authRequired).toBe(true);
    expect(authResult.transientError).toBeUndefined();
    outbox = await listUserOutbox(USER_ID);
    expect(outbox).toHaveLength(1);
    expect(outbox[0].status).toBe('pending');
    expect(outbox[0].attempts).toBe(1);

    // 3. Permanent 409 / Postgres 23505 rolls back snapshot (or removes failed temp create) and deletes outbox entry
    await putCachedTransaction({
      id: 'temp-trans',
      userId: USER_ID,
      amount: 100,
      type: 'expense',
      category: 'Food',
      transactionDate: '2026-05-14',
      note: 'Temp rejected',
      createdAt: '2026-05-14T00:00:00.000Z',
      updatedAt: '2026-05-14T00:00:00.000Z',
      _syncStatus: 'pending_create',
      _localUpdatedAt: 1000,
    });

    const snapshotBudget: CachedBudget = {
      id: 'srv-budget-perm',
      userId: USER_ID,
      category: 'Food',
      monthlyLimit: 5000,
      month: '2026-05-01',
      createdAt: '2026-05-01T00:00:00.000Z',
      updatedAt: '2026-05-01T00:00:00.000Z',
      _syncStatus: 'synced',
      _localUpdatedAt: 1000,
    };
    await putCachedBudget({
      ...snapshotBudget,
      monthlyLimit: 9999,
      _syncStatus: 'pending_update',
      _clientMutationId: 'mut-perm-budget',
    });
    await enqueueMutation({
      clientMutationId: 'mut-perm-budget',
      userId: USER_ID,
      entityType: 'budget',
      operation: 'update',
      entityId: 'srv-budget-perm',
      payload: { category: 'Food', monthly_limit: 9999 },
      previousSnapshot: snapshotBudget as unknown as Record<string, unknown>,
    });

    const permResult = await flushOutbox({
      ownerId: 'tab-err-3',
      userId: USER_ID,
      authSession: makeAuthSession(),
      transport: makeMockTransport({
        createTransaction: vi.fn(async () => ({
          data: null,
          error: 'RLS policy violation',
          status: 403,
          code: '42501',
        })),
        updateBudget: vi.fn(async () => ({
          data: null,
          error: 'duplicate key value violates unique constraint',
          status: 409,
          code: '23505',
        })),
      }),
    });

    expect(permResult.failedCount).toBe(2);
    expect(permResult.permanentErrors).toHaveLength(2);
    expect(await listUserOutbox(USER_ID)).toEqual([]);
    expect(await getCachedTransaction('temp-trans')).toBeUndefined();
    const rolledBackBudget = await getCachedBudget('srv-budget-perm');
    expect(rolledBackBudget?.monthlyLimit).toBe(5000);
    expect(rolledBackBudget?._syncStatus).toBe('synced');
  });

  it('handleSyncEvent throws on transientError for SW retry and resolves cleanly on 401 authRequired or success', async () => {
    await setSyncMeta(SYNC_META_KEYS.authSession, makeAuthSession());

    await putCachedTransaction({
      id: 'temp-sw-1',
      userId: USER_ID,
      amount: 400,
      type: 'expense',
      category: 'Food',
      transactionDate: '2026-05-14',
      note: 'SW sync item',
      createdAt: '2026-05-14T10:00:00.000Z',
      updatedAt: '2026-05-14T10:00:00.000Z',
      _syncStatus: 'pending_create',
      _localUpdatedAt: 1000,
    });
    await enqueueMutation({
      clientMutationId: 'mut-sw-1',
      userId: USER_ID,
      entityType: 'transaction',
      operation: 'create',
      entityId: 'temp-sw-1',
      tempId: 'temp-sw-1',
      payload: {
        user_id: USER_ID,
        amount: 400,
        type: 'expense',
        category: 'Food',
        transaction_date: '2026-05-14',
        note: 'SW sync item',
      },
    });

    const syncEvent = { tag: BACKGROUND_SYNC_TAG } as SyncEvent;

    // 500 transient error -> handleSyncEvent throws so browser retries Background Sync
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ message: 'Internal Error' }), { status: 500 })),
    );
    await expect(handleSyncEvent(syncEvent)).rejects.toThrow('Internal Error');
    expect((await listUserOutbox(USER_ID))[0].status).toBe('pending');

    // 401 authRequired -> handleSyncEvent resolves cleanly (does not spin SW)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ message: 'JWT expired' }), { status: 401 })),
    );
    await expect(handleSyncEvent(syncEvent)).resolves.toBeUndefined();
    expect((await listUserOutbox(USER_ID))[0].status).toBe('pending');

    // 201 success -> resolves cleanly, removes outbox item, reconciles temp-sw-1 -> srv-sw-1
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify([
            {
              id: 'srv-sw-1',
              user_id: USER_ID,
              amount: 400,
              type: 'expense',
              category: 'Food',
              transaction_date: '2026-05-14',
              note: 'SW sync item',
              created_at: '2026-05-14T10:00:00.000Z',
              updated_at: '2026-05-14T10:00:00.000Z',
            },
          ]),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    await expect(handleSyncEvent(syncEvent)).resolves.toBeUndefined();
    expect(await listUserOutbox(USER_ID)).toEqual([]);
    expect((await getCachedTransaction('srv-sw-1'))?._syncStatus).toBe('synced');
    expect(typeof (await getSyncMeta<number>(SYNC_META_KEYS.lastSyncedAt))).toBe('number');
  });
});
