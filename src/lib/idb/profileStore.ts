import type { UserProfile } from '@/types';
import type { CachedProfile } from '@/types/pwa';
import { getRecord, openDb, putRecord, transactionDone } from './db';
import { IDB_STORES } from './schema';

export async function getCachedProfile(
  userId: string,
): Promise<CachedProfile | null> {
  const record = await getRecord<CachedProfile>(IDB_STORES.profiles, userId);
  return record ?? null;
}

export async function markProfileSynced(
  profile: UserProfile,
): Promise<CachedProfile> {
  const synced: CachedProfile = {
    ...profile,
    _syncStatus: 'synced',
    _localUpdatedAt: Date.now(),
  };
  await putRecord(IDB_STORES.profiles, synced);
  return synced;
}

/**
 * Upserts a server-fetched profile while preserving a pending local update
 * until outbox sync confirms or rolls back.
 */
export async function upsertCachedProfile(
  profile: UserProfile,
): Promise<CachedProfile> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.profiles, 'readwrite');
  const store = tx.objectStore(IDB_STORES.profiles);
  const req = store.get(profile.id);

  let result: CachedProfile = {
    ...profile,
    _syncStatus: 'synced',
    _localUpdatedAt: Date.now(),
  };

  req.onsuccess = () => {
    const existing = req.result as CachedProfile | undefined;
    if (existing && existing._syncStatus === 'pending_update') {
      result = existing;
      return;
    }
    store.put(result);
  };

  await transactionDone(tx);
  return result;
}

export async function updateCachedProfilePartial(
  userId: string,
  partial: Partial<UserProfile>,
  options: {
    syncStatus?: 'synced' | 'pending_update';
    fallbackEmail?: string;
  } = {},
): Promise<CachedProfile> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.profiles, 'readwrite');
  const store = tx.objectStore(IDB_STORES.profiles);
  const req = store.get(userId);
  const nowIso = new Date().toISOString();
  const now = Date.now();

  let updated!: CachedProfile;

  req.onsuccess = () => {
    const existing = req.result as CachedProfile | undefined;
    const base: UserProfile = existing ?? {
      id: userId,
      email: options.fallbackEmail ?? '',
      fullName: null,
      avatarUrl: null,
      defaultCurrency: 'INR',
      dateFormat: 'MMM d, yyyy',
      themePreference: 'system',
      showBudgetOverview: true,
      showRecentTransactions: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    updated = {
      ...base,
      ...partial,
      id: userId,
      updatedAt: partial.updatedAt ?? nowIso,
      _syncStatus: options.syncStatus ?? 'pending_update',
      _localUpdatedAt: now,
    };

    store.put(updated);
  };

  await transactionDone(tx);
  return updated;
}

export async function rollbackCachedProfile(
  userId: string,
  previousSnapshot: Record<string, unknown> | null | undefined,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.profiles, 'readwrite');
  const store = tx.objectStore(IDB_STORES.profiles);

  if (!previousSnapshot) {
    store.delete(userId);
  } else {
    const prev = previousSnapshot as unknown as CachedProfile;
    store.put({
      ...prev,
      _syncStatus: 'synced',
      _localUpdatedAt: Date.now(),
    });
  }

  await transactionDone(tx);
}
