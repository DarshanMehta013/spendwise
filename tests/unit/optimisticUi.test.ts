import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockServerState = vi.hoisted(() => ({
  transactions: [] as Array<Record<string, unknown>>,
  budgets: [] as Array<Record<string, unknown>>,
  profile: null as Record<string, unknown> | null,
  queryCount: 0,
}));

vi.mock('@/lib/supabase', () => {
  const createBuilder = (table: string) => {
    const getRows = () => {
      if (table === 'transactions') return mockServerState.transactions;
      if (table === 'budgets') return mockServerState.budgets;
      if (table === 'profiles') {
        return mockServerState.profile ? [mockServerState.profile] : [];
      }
      return [];
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      lte: () => builder,
      or: () => builder,
      order: () => builder,
      range: async () => {
        mockServerState.queryCount += 1;
        return { data: getRows(), error: null };
      },
      maybeSingle: async () => {
        mockServerState.queryCount += 1;
        return { data: mockServerState.profile, error: null };
      },
      then: (
        onFulfilled?: (val: { data: unknown[]; error: null }) => unknown,
        onRejected?: (err: unknown) => unknown,
      ) => {
        mockServerState.queryCount += 1;
        return Promise.resolve({ data: getRows(), error: null }).then(
          onFulfilled,
          onRejected,
        );
      },
    };

    return builder;
  };

  return {
    isSupabaseConfigured: true,
    supabase: {
      from: (table: string) => createBuilder(table),
    },
  };
});

import {
  getCachedBudget,
  putCachedBudget,
  rollbackCachedBudget,
} from '@/lib/idb/budgetStore';
import { listUserOutbox } from '@/lib/idb/outboxStore';
import {
  getCachedProfile,
  markProfileSynced,
  rollbackCachedProfile,
} from '@/lib/idb/profileStore';
import {
  getCachedTransaction,
  putCachedTransaction,
  rollbackCachedTransaction,
} from '@/lib/idb/transactionStore';
import {
  createBudget,
  deleteBudget,
  listBudgetsByMonth,
  updateBudget,
} from '@/services/budgetService';
import {
  getOwnProfile,
  updateOwnPreferences,
  updateOwnProfile,
} from '@/services/profileService';
import {
  createTransaction,
  deleteTransaction,
  listAllUserTransactions,
  listTransactions,
  updateTransaction,
} from '@/services/transactionService';
import type { TransactionFiltersState, UserPreferences, UserProfile } from '@/types';
import type { CachedBudget, CachedTransaction } from '@/types/pwa';

const USER_ID = 'user-opt-123';

const DEFAULT_FILTERS: TransactionFiltersState = {
  search: '',
  type: 'all',
  category: 'all',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  sortBy: 'newest',
};

function setNavigatorOnline(online: boolean): void {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
}

describe('Optimistic UI, offline persistence & rollback', () => {
  beforeEach(() => {
    mockServerState.transactions = [];
    mockServerState.budgets = [];
    mockServerState.profile = null;
    mockServerState.queryCount = 0;
  });

  describe('Transactions optimistic CRUD & read-merge', () => {
    it('immediately persists temp-* pending_create in IDB, enqueues outbox, and merges over stale online reads', async () => {
      setNavigatorOnline(false);

      const res = await createTransaction(USER_ID, {
        amount: 340,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Offline lunch',
      });

      expect(res.error).toBeNull();
      expect(res.data).not.toBeNull();
      const created = res.data as CachedTransaction;
      expect(created.id.startsWith('temp-')).toBe(true);
      expect(created._syncStatus).toBe('pending_create');
      expect(created.amount).toBe(340);

      const stored = await getCachedTransaction(created.id);
      expect(stored?._syncStatus).toBe('pending_create');
      expect(stored?.note).toBe('Offline lunch');

      const outbox = await listUserOutbox(USER_ID);
      expect(outbox).toHaveLength(1);
      expect(outbox[0]).toMatchObject({
        entityType: 'transaction',
        operation: 'create',
        entityId: created.id,
        tempId: created.id,
        status: 'pending',
        previousSnapshot: null,
      });

      // Even when online with stale server rows (missing the temp transaction),
      // listTransactions and listAllUserTransactions return the optimistic record.
      setNavigatorOnline(true);
      mockServerState.transactions = [
        {
          id: 'srv-tx-1',
          user_id: USER_ID,
          amount: 100,
          type: 'expense',
          category: 'Transport',
          transaction_date: '2026-05-10',
          note: 'Server bus ticket',
          created_at: '2026-05-10T08:00:00.000Z',
          updated_at: '2026-05-10T08:00:00.000Z',
        },
      ];

      const paged = await listTransactions({
        userId: USER_ID,
        page: 1,
        pageSize: 10,
        filters: DEFAULT_FILTERS,
      });
      expect(paged.error).toBeNull();
      expect(paged.data?.items.map((t) => t.id)).toEqual([created.id, 'srv-tx-1']);

      const all = await listAllUserTransactions(USER_ID);
      expect(all.error).toBeNull();
      expect(all.data?.map((t) => t.id)).toEqual([created.id, 'srv-tx-1']);
      expect(mockServerState.queryCount).toBeGreaterThanOrEqual(2);
    });

    it('persists optimistic updateTransaction and deleteTransaction and preserves them over stale server reads', async () => {
      const existingA: CachedTransaction = {
        id: 'srv-tx-a',
        userId: USER_ID,
        amount: 200,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-12',
        note: 'Original note',
        createdAt: '2026-05-12T10:00:00.000Z',
        updatedAt: '2026-05-12T10:00:00.000Z',
        _syncStatus: 'synced',
        _localUpdatedAt: 1000,
      };
      const existingB: CachedTransaction = {
        ...existingA,
        id: 'srv-tx-b',
        amount: 500,
        note: 'To be deleted',
        transactionDate: '2026-05-11',
      };
      await putCachedTransaction(existingA);
      await putCachedTransaction(existingB);

      setNavigatorOnline(false);

      const updRes = await updateTransaction(USER_ID, 'srv-tx-a', {
        amount: 275,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-12',
        note: 'Updated offline note',
      });
      expect(updRes.error).toBeNull();
      expect((updRes.data as CachedTransaction)._syncStatus).toBe('pending_update');
      expect(updRes.data?.amount).toBe(275);

      const delRes = await deleteTransaction(USER_ID, 'srv-tx-b');
      expect(delRes.error).toBeNull();

      const storedB = await getCachedTransaction('srv-tx-b');
      expect(storedB?._syncStatus).toBe('pending_delete');

      const outbox = await listUserOutbox(USER_ID);
      expect(outbox).toHaveLength(2);
      expect(outbox[0]).toMatchObject({
        entityType: 'transaction',
        operation: 'update',
        entityId: 'srv-tx-a',
      });
      expect((outbox[0].previousSnapshot as { amount?: number })?.amount).toBe(200);
      expect(outbox[1]).toMatchObject({
        entityType: 'transaction',
        operation: 'delete',
        entityId: 'srv-tx-b',
      });

      // Online read returns stale server state (old amount on A, B still present)
      setNavigatorOnline(true);
      mockServerState.transactions = [
        {
          id: 'srv-tx-a',
          user_id: USER_ID,
          amount: 200,
          type: 'expense',
          category: 'Food',
          transaction_date: '2026-05-12',
          note: 'Original note',
          created_at: '2026-05-12T10:00:00.000Z',
          updated_at: '2026-05-12T10:00:00.000Z',
        },
        {
          id: 'srv-tx-b',
          user_id: USER_ID,
          amount: 500,
          type: 'expense',
          category: 'Food',
          transaction_date: '2026-05-11',
          note: 'To be deleted',
          created_at: '2026-05-12T10:00:00.000Z',
          updated_at: '2026-05-12T10:00:00.000Z',
        },
      ];

      const merged = await listAllUserTransactions(USER_ID);
      expect(merged.data).toHaveLength(1);
      expect(merged.data?.[0].id).toBe('srv-tx-a');
      expect(merged.data?.[0].amount).toBe(275);
      expect(merged.data?.[0].note).toBe('Updated offline note');
    });

    it('cancels create(tempId) + delete(tempId) offline locally with zero outbox entries remaining', async () => {
      setNavigatorOnline(false);

      const createRes = await createTransaction(USER_ID, {
        amount: 90,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Temp snack',
      });
      const tempId = createRes.data!.id;
      expect(await listUserOutbox(USER_ID)).toHaveLength(1);

      await deleteTransaction(USER_ID, tempId);

      expect(await getCachedTransaction(tempId)).toBeUndefined();
      expect(await listUserOutbox(USER_ID)).toEqual([]);
    });
  });

  describe('Budgets optimistic CRUD, duplicate guard & read-merge', () => {
    it('immediately persists optimistic budget mutations, enforces local (userId, category, month) uniqueness, and merges over stale server rows', async () => {
      const month = '2026-05-01';
      setNavigatorOnline(false);

      const createdRes = await createBudget(USER_ID, {
        category: 'Food',
        monthlyLimit: 6000,
        month,
      });
      expect(createdRes.error).toBeNull();
      const created = createdRes.data as CachedBudget;
      expect(created.id.startsWith('temp-')).toBe(true);
      expect(created._syncStatus).toBe('pending_create');

      // Duplicate in same (userId, category, month) is rejected locally
      const dupRes = await createBudget(USER_ID, {
        category: 'Food',
        monthlyLimit: 8000,
        month,
      });
      expect(dupRes.data).toBeNull();
      expect(dupRes.error).toBe(
        'A budget for this category already exists for the selected month.',
      );

      // Different category succeeds
      const travelRes = await createBudget(USER_ID, {
        category: 'Travel',
        monthlyLimit: 4000,
        month,
      });
      expect(travelRes.error).toBeNull();
      const travelBudget = travelRes.data!;

      // Updating Travel to Food conflicts with existing Food budget
      const dupUpdateRes = await updateBudget(USER_ID, travelBudget.id, {
        category: 'Food',
        monthlyLimit: 4500,
      });
      expect(dupUpdateRes.data).toBeNull();
      expect(dupUpdateRes.error).toBe(
        'A budget for this category already exists for the selected month.',
      );

      // Updating Travel's own limit succeeds and keeps pending_create on temp record
      const validUpdateRes = await updateBudget(USER_ID, travelBudget.id, {
        category: 'Travel',
        monthlyLimit: 4500,
      });
      expect(validUpdateRes.error).toBeNull();
      expect(validUpdateRes.data?.monthlyLimit).toBe(4500);
      expect((validUpdateRes.data as CachedBudget)._syncStatus).toBe('pending_create');

      // Online read returning stale server rows still preserves optimistic budgets
      setNavigatorOnline(true);
      mockServerState.budgets = [
        {
          id: 'srv-budget-utilities',
          user_id: USER_ID,
          category: 'Utilities',
          monthly_limit: 2000,
          month,
          created_at: '2026-05-01T00:00:00.000Z',
          updated_at: '2026-05-01T00:00:00.000Z',
        },
      ];

      const mergedBudgets = await listBudgetsByMonth(USER_ID, month);
      expect(mergedBudgets.error).toBeNull();
      expect(mergedBudgets.data?.map((b) => b.category)).toEqual([
        'Food',
        'Travel',
        'Utilities',
      ]);
      expect(
        mergedBudgets.data?.find((b) => b.category === 'Travel')?.monthlyLimit,
      ).toBe(4500);

      // Deleting Food offline cancels its temp create locally, allowing re-creation in Food
      setNavigatorOnline(false);
      await deleteBudget(USER_ID, created.id);
      const recreateFood = await createBudget(USER_ID, {
        category: 'Food',
        monthlyLimit: 7000,
        month,
      });
      expect(recreateFood.error).toBeNull();
    });

    it('cancels create(tempId) + delete(tempId) offline for budgets with zero outbox entries', async () => {
      setNavigatorOnline(false);

      const res = await createBudget(USER_ID, {
        category: 'Entertainment',
        monthlyLimit: 2500,
        month: '2026-05-01',
      });
      const tempId = res.data!.id;
      expect(await listUserOutbox(USER_ID)).toHaveLength(1);

      await deleteBudget(USER_ID, tempId);

      expect(await getCachedBudget(tempId)).toBeUndefined();
      expect(await listUserOutbox(USER_ID)).toEqual([]);
    });

    it('marks synced budget as pending_delete and excludes it from merged listBudgetsByMonth', async () => {
      const month = '2026-05-01';
      await putCachedBudget({
        id: 'srv-b-1',
        userId: USER_ID,
        category: 'Food',
        monthlyLimit: 5000,
        month,
        createdAt: '2026-05-01T00:00:00.000Z',
        updatedAt: '2026-05-01T00:00:00.000Z',
        _syncStatus: 'synced',
        _localUpdatedAt: 1000,
      });

      setNavigatorOnline(false);
      await deleteBudget(USER_ID, 'srv-b-1');

      const stored = await getCachedBudget('srv-b-1');
      expect(stored?._syncStatus).toBe('pending_delete');

      const outbox = await listUserOutbox(USER_ID);
      expect(outbox).toHaveLength(1);
      expect(outbox[0]).toMatchObject({
        entityType: 'budget',
        operation: 'delete',
        entityId: 'srv-b-1',
      });

      setNavigatorOnline(true);
      mockServerState.budgets = [
        {
          id: 'srv-b-1',
          user_id: USER_ID,
          category: 'Food',
          monthly_limit: 5000,
          month,
          created_at: '2026-05-01T00:00:00.000Z',
          updated_at: '2026-05-01T00:00:00.000Z',
        },
      ];

      const list = await listBudgetsByMonth(USER_ID, month);
      expect(list.data).toEqual([]);
    });
  });

  describe('Profile & Preferences optimistic updates & read-merge', () => {
    it('updates profile and preferences immediately in IDB and preserves them over stale getOwnProfile responses', async () => {
      const initialProfile: UserProfile = {
        id: USER_ID,
        email: 'opt@example.com',
        fullName: 'Initial User',
        avatarUrl: null,
        defaultCurrency: 'INR',
        dateFormat: 'MMM d, yyyy',
        themePreference: 'system',
        showBudgetOverview: true,
        showRecentTransactions: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };
      await markProfileSynced(initialProfile);

      setNavigatorOnline(false);

      const profRes = await updateOwnProfile(USER_ID, {
        fullName: 'Updated Offline Name',
        avatarUrl: 'https://example.com/avatar.png',
      });
      expect(profRes.error).toBeNull();
      expect(profRes.data?.fullName).toBe('Updated Offline Name');
      expect((await getCachedProfile(USER_ID))?._syncStatus).toBe('pending_update');

      const nextPrefs: UserPreferences = {
        defaultCurrency: 'USD',
        dateFormat: 'yyyy-MM-dd',
        themePreference: 'dark',
        showBudgetOverview: false,
        showRecentTransactions: true,
      };
      const prefRes = await updateOwnPreferences(USER_ID, nextPrefs);
      expect(prefRes.error).toBeNull();
      expect(prefRes.data?.defaultCurrency).toBe('USD');
      expect(prefRes.data?.themePreference).toBe('dark');
      expect(prefRes.data?.showBudgetOverview).toBe(false);

      const outbox = await listUserOutbox(USER_ID);
      expect(outbox).toHaveLength(2);
      expect(outbox[0]).toMatchObject({
        entityType: 'profile',
        operation: 'update',
        entityId: USER_ID,
      });
      expect(outbox[1]).toMatchObject({
        entityType: 'preferences',
        operation: 'update',
        entityId: USER_ID,
      });

      // Online getOwnProfile returns stale server row — merged IDB state wins
      setNavigatorOnline(true);
      mockServerState.profile = {
        id: USER_ID,
        email: 'opt@example.com',
        full_name: 'Stale Server Name',
        avatar_url: null,
        default_currency: 'INR',
        date_format: 'MMM d, yyyy',
        theme_preference: 'light',
        show_budget_overview: true,
        show_recent_transactions: true,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
      };

      const fetched = await getOwnProfile(USER_ID);
      expect(fetched.error).toBeNull();
      expect(fetched.data?.fullName).toBe('Updated Offline Name');
      expect(fetched.data?.defaultCurrency).toBe('USD');
      expect(fetched.data?.themePreference).toBe('dark');
      expect(fetched.data?.showBudgetOverview).toBe(false);
    });
  });

  describe('Rollback helpers', () => {
    it('rollbackCachedTransaction deletes failed create temp record and restores previousSnapshot for update/delete', async () => {
      await putCachedTransaction({
        id: 'temp-fail-tx',
        userId: USER_ID,
        amount: 999,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-14',
        note: 'Failed create',
        createdAt: '2026-05-14T00:00:00.000Z',
        updatedAt: '2026-05-14T00:00:00.000Z',
        _syncStatus: 'pending_create',
        _localUpdatedAt: 1000,
      });

      await rollbackCachedTransaction('temp-fail-tx', null);
      expect(await getCachedTransaction('temp-fail-tx')).toBeUndefined();

      const snapshot: CachedTransaction = {
        id: 'tx-existing',
        userId: USER_ID,
        amount: 150,
        type: 'expense',
        category: 'Food',
        transactionDate: '2026-05-10',
        note: 'Before edit',
        createdAt: '2026-05-10T00:00:00.000Z',
        updatedAt: '2026-05-10T00:00:00.000Z',
        _syncStatus: 'synced',
        _localUpdatedAt: 1000,
      };
      await putCachedTransaction({
        ...snapshot,
        amount: 9999,
        note: 'Rejected edit',
        _syncStatus: 'pending_update',
        _clientMutationId: 'mut-rejected',
      });

      await rollbackCachedTransaction(
        'tx-existing',
        snapshot as unknown as Record<string, unknown>,
      );

      const restored = await getCachedTransaction('tx-existing');
      expect(restored?.amount).toBe(150);
      expect(restored?.note).toBe('Before edit');
      expect(restored?._syncStatus).toBe('synced');
      expect(restored?._clientMutationId).toBeUndefined();
    });

    it('rollbackCachedBudget deletes failed create temp record and restores previousSnapshot', async () => {
      await putCachedBudget({
        id: 'temp-fail-budget',
        userId: USER_ID,
        category: 'Food',
        monthlyLimit: 1000,
        month: '2026-05-01',
        createdAt: '2026-05-01T00:00:00.000Z',
        updatedAt: '2026-05-01T00:00:00.000Z',
        _syncStatus: 'pending_create',
        _localUpdatedAt: 1000,
      });

      await rollbackCachedBudget('temp-fail-budget', null);
      expect(await getCachedBudget('temp-fail-budget')).toBeUndefined();

      const snapshot: CachedBudget = {
        id: 'budget-existing',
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
        ...snapshot,
        monthlyLimit: 99999,
        _syncStatus: 'pending_update',
        _clientMutationId: 'mut-budget-rejected',
      });

      await rollbackCachedBudget(
        'budget-existing',
        snapshot as unknown as Record<string, unknown>,
      );

      const restored = await getCachedBudget('budget-existing');
      expect(restored?.monthlyLimit).toBe(5000);
      expect(restored?._syncStatus).toBe('synced');
      expect(restored?._clientMutationId).toBeUndefined();
    });

    it('rollbackCachedProfile restores previousSnapshot or deletes when no snapshot existed', async () => {
      const snapshot: UserProfile = {
        id: USER_ID,
        email: 'opt@example.com',
        fullName: 'Snapshot Name',
        avatarUrl: null,
        defaultCurrency: 'INR',
        dateFormat: 'MMM d, yyyy',
        themePreference: 'light',
        showBudgetOverview: true,
        showRecentTransactions: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };
      await markProfileSynced({
        ...snapshot,
        fullName: 'Rejected Name',
        defaultCurrency: 'EUR',
      });

      await rollbackCachedProfile(
        USER_ID,
        snapshot as unknown as Record<string, unknown>,
      );

      const restored = await getCachedProfile(USER_ID);
      expect(restored?.fullName).toBe('Snapshot Name');
      expect(restored?.defaultCurrency).toBe('INR');
      expect(restored?._syncStatus).toBe('synced');

      await rollbackCachedProfile(USER_ID, null);
      expect(await getCachedProfile(USER_ID)).toBeNull();
    });
  });
});
