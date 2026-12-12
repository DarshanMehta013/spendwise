import { useCallback, useEffect, useState } from 'react';
import { getSyncMeta } from '@/lib/idb/db';
import { getOutboxCounts } from '@/lib/idb/outboxStore';
import { SYNC_META_KEYS } from '@/lib/idb/schema';
import { getPeriodicSyncStatus } from '@/lib/pwa/periodicSync';
import {
  flushOutboxInClient,
  isClientSyncing,
} from '@/lib/pwa/syncManager';
import { useAuth } from '@/hooks/useAuth';
import { isBackgroundFetchSupported } from '@/services/backgroundFetchService';
import type { SyncStatusSummary } from '@/types/pwa';
import {
  DATA_UPDATED_EVENT,
  OUTBOX_ENQUEUED_EVENT,
  SYNC_STATUS_EVENT,
} from '@/utils/events';

export interface UseSyncStatusResult extends SyncStatusSummary {
  triggerSyncNow: () => Promise<void>;
}

function getInitialOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

export function useSyncStatus(): UseSyncStatusResult {
  const { user } = useAuth();
  const userId = user?.id;

  const [state, setState] = useState<SyncStatusSummary>(() => ({
    isOnline: getInitialOnline(),
    pendingCount: 0,
    failedCount: 0,
    isSyncing: isClientSyncing(),
    lastSyncedAt: null,
    lastPeriodicSyncAt: null,
    periodicSyncStatus: getPeriodicSyncStatus(),
    backgroundFetchSupported: isBackgroundFetchSupported(),
  }));

  const refreshStatus = useCallback(async () => {
    const isOnline = getInitialOnline();
    const periodicSyncStatus = getPeriodicSyncStatus();
    const backgroundFetchSupported = isBackgroundFetchSupported();

    try {
      const [counts, lastSyncedAt, lastPeriodicSyncAt] = await Promise.all([
        userId
          ? getOutboxCounts(userId)
          : Promise.resolve({
              pendingCount: 0,
              failedCount: 0,
              syncingCount: 0,
            }),
        getSyncMeta<number>(SYNC_META_KEYS.lastSyncedAt),
        getSyncMeta<number>(SYNC_META_KEYS.lastPeriodicSync),
      ]);

      setState({
        isOnline,
        pendingCount: counts.pendingCount,
        failedCount: counts.failedCount,
        isSyncing: isClientSyncing() || counts.syncingCount > 0,
        lastSyncedAt: typeof lastSyncedAt === 'number' ? lastSyncedAt : null,
        lastPeriodicSyncAt:
          typeof lastPeriodicSyncAt === 'number' ? lastPeriodicSyncAt : null,
        periodicSyncStatus,
        backgroundFetchSupported,
      });
    } catch {
      setState((prev) => ({
        ...prev,
        isOnline,
        isSyncing: isClientSyncing(),
        periodicSyncStatus,
        backgroundFetchSupported,
      }));
    }
  }, [userId]);

  useEffect(() => {
    void refreshStatus();

    const handleChange = () => {
      void refreshStatus();
    };

    window.addEventListener('online', handleChange);
    window.addEventListener('offline', handleChange);
    window.addEventListener(SYNC_STATUS_EVENT, handleChange);
    window.addEventListener(DATA_UPDATED_EVENT, handleChange);
    window.addEventListener(OUTBOX_ENQUEUED_EVENT, handleChange);

    return () => {
      window.removeEventListener('online', handleChange);
      window.removeEventListener('offline', handleChange);
      window.removeEventListener(SYNC_STATUS_EVENT, handleChange);
      window.removeEventListener(DATA_UPDATED_EVENT, handleChange);
      window.removeEventListener(OUTBOX_ENQUEUED_EVENT, handleChange);
    };
  }, [refreshStatus]);

  const triggerSyncNow = useCallback(async () => {
    await flushOutboxInClient(userId);
  }, [userId]);

  return {
    ...state,
    triggerSyncNow,
  };
}
