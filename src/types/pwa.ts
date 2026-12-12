import type { Budget, Transaction, UserProfile } from '@/types';

export type RecordSyncStatus =
  | 'synced'
  | 'pending_create'
  | 'pending_update'
  | 'pending_delete';

export type CachedTransaction = Transaction & {
  _syncStatus?: RecordSyncStatus;
  _clientMutationId?: string;
  _localUpdatedAt: number;
};

export type CachedBudget = Budget & {
  _syncStatus?: RecordSyncStatus;
  _clientMutationId?: string;
  _localUpdatedAt: number;
};

export type CachedProfile = UserProfile & {
  _syncStatus?: 'synced' | 'pending_update';
  _localUpdatedAt: number;
};

export type OutboxEntityType = 'transaction' | 'budget' | 'profile' | 'preferences';
export type OutboxOperation = 'create' | 'update' | 'delete';
export type OutboxStatus = 'pending' | 'syncing' | 'failed';

export interface OutboxMutation {
  clientMutationId: string;
  userId: string;
  entityType: OutboxEntityType;
  operation: OutboxOperation;
  entityId: string;
  tempId?: string;
  payload: Record<string, unknown>;
  previousSnapshot?: Record<string, unknown> | null;
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface IdMappingRecord {
  tempId: string;
  serverId: string;
  entityType: 'transaction' | 'budget';
  userId: string;
  createdAt: number;
}

export interface StoredAuthSession {
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
  userId: string;
  email: string;
  expiresAt: number;
}

export interface LastUserSnapshot {
  userId: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  cachedAt: number;
}

export interface SyncLockRecord {
  ownerId: string;
  acquiredAt: number;
  expiresAt: number;
}

export interface SyncMetaRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
}

export type BackgroundFetchStatus = 'in_progress' | 'completed' | 'failed' | 'aborted';

export interface BackgroundFetchRecord {
  id: string;
  userId: string;
  title: string;
  filename: string;
  mimeType: string;
  cacheKeys: string[];
  status: BackgroundFetchStatus;
  mode: 'background_fetch' | 'fallback_fetch' | 'offline_snapshot';
  downloadedBytes: number;
  totalBytes: number;
  createdAt: number;
  completedAt: number | null;
  error: string | null;
}

export type PeriodicSyncStatus =
  | 'registered'
  | 'unsupported'
  | 'denied'
  | 'error'
  | 'idle';

export interface SyncStatusSummary {
  isOnline: boolean;
  pendingCount: number;
  failedCount: number;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  lastPeriodicSyncAt: number | null;
  periodicSyncStatus: PeriodicSyncStatus;
  backgroundFetchSupported: boolean;
}

export type SwSyncBroadcastMessage =
  | {
      type: 'SYNC_COMPLETED';
      syncedCount: number;
      failedCount: number;
      timestamp: number;
    }
  | { type: 'SYNC_AUTH_REQUIRED' }
  | { type: 'SYNC_ITEM_FAILED'; clientMutationId: string; error: string }
  | { type: 'PERIODIC_SYNC_COMPLETED'; timestamp: number }
  | { type: 'BACKGROUND_FETCH_SUCCESS'; id: string; downloadedBytes: number }
  | { type: 'BACKGROUND_FETCH_FAIL'; id: string; error: string }
  | { type: 'BACKGROUND_FETCH_ABORT'; id: string };
