import { getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import { PERIODIC_SYNC_TAG, SYNC_META_KEYS } from '@/lib/idb/schema';
import { refreshPeriodicDataInWorker } from '@/lib/pwa/syncEngine';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { listBudgetsByMonth } from '@/services/budgetService';
import { listAllUserTransactions } from '@/services/transactionService';
import type { PeriodicSyncStatus, StoredAuthSession } from '@/types/pwa';
import { notifyDataUpdated, notifySyncStatusChanged } from '@/utils/events';

export const PERIODIC_SYNC_MIN_INTERVAL_MS = 12 * 60 * 60 * 1000;
export const FALLBACK_PERIODIC_STALE_MS = 15 * 60 * 1000;

let currentPeriodicSyncStatus: PeriodicSyncStatus = 'idle';

export function getPeriodicSyncStatus(): PeriodicSyncStatus {
  return currentPeriodicSyncStatus;
}

function setStatus(status: PeriodicSyncStatus): PeriodicSyncStatus {
  currentPeriodicSyncStatus = status;
  notifySyncStatusChanged();
  return status;
}

async function getSwRegistrationForPeriodicSync(): Promise<ServiceWorkerRegistration | null> {
  if (
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !navigator.serviceWorker
  ) {
    return null;
  }

  try {
    if (typeof navigator.serviceWorker.getRegistration === 'function') {
      const existing = await navigator.serviceWorker.getRegistration();
      if (existing) {
        return existing;
      }
    }

    if (navigator.serviceWorker.ready) {
      return await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => {
          setTimeout(() => resolve(null), 2000);
        }),
      ]);
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Safely feature-detects and registers Periodic Background Sync (`spendwise-periodic-refresh`).
 * Never throws when unsupported or denied.
 */
export async function registerPeriodicSync(): Promise<PeriodicSyncStatus> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return setStatus('unsupported');
  }

  try {
    const registration = await getSwRegistrationForPeriodicSync();
    if (
      !registration ||
      !('periodicSync' in registration) ||
      !registration.periodicSync
    ) {
      return setStatus('unsupported');
    }

    if (
      'permissions' in navigator &&
      navigator.permissions &&
      typeof navigator.permissions.query === 'function'
    ) {
      try {
        const permission = await navigator.permissions.query({
          name: 'periodic-background-sync' as PermissionName,
        });
        if (permission.state === 'denied') {
          return setStatus('denied');
        }
      } catch {
        // Some browsers do not recognize 'periodic-background-sync' in permissions.query
      }
    }

    await registration.periodicSync.register(PERIODIC_SYNC_TAG, {
      minInterval: PERIODIC_SYNC_MIN_INTERVAL_MS,
    });

    return setStatus('registered');
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'name' in err &&
      (err as { name?: unknown }).name === 'NotAllowedError'
    ) {
      return setStatus('denied');
    }
    return setStatus('error');
  }
}

function getCurrentMonthFirstDay(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

/**
 * Fallback periodic refresh for browsers where PeriodicSyncManager is unsupported/denied.
 * Refreshes transactions and current-month budgets when online and older than `staleMs`.
 */
export async function runFallbackPeriodicRefreshIfStale(
  userId?: string,
  staleMs: number = FALLBACK_PERIODIC_STALE_MS,
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  try {
    const lastPeriodic = await getSyncMeta<number>(
      SYNC_META_KEYS.lastPeriodicSync,
    );
    if (
      typeof lastPeriodic === 'number' &&
      Date.now() - lastPeriodic < staleMs
    ) {
      return false;
    }

    const storedAuth = await getSyncMeta<StoredAuthSession>(
      SYNC_META_KEYS.authSession,
    );
    if (storedAuth) {
      const workerResult = await refreshPeriodicDataInWorker(storedAuth);
      if (workerResult.refreshed) {
        notifyDataUpdated();
        notifySyncStatusChanged();
        return true;
      }
    }

    if (userId && isSupabaseConfigured && supabase) {
      const [txRes, budgetRes] = await Promise.all([
        listAllUserTransactions(userId),
        listBudgetsByMonth(userId, getCurrentMonthFirstDay()),
      ]);
      if (!txRes.error && !budgetRes.error) {
        await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, Date.now());
        notifyDataUpdated();
        notifySyncStatusChanged();
        return true;
      }
    }
  } catch {
    // Graceful non-throwing fallback
  }

  return false;
}
