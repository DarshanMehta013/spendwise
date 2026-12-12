export const DATA_UPDATED_EVENT = 'spendwise:data-updated';
export const SYNC_STATUS_EVENT = 'spendwise:sync-status';
export const OUTBOX_ENQUEUED_EVENT = 'spendwise:outbox-enqueued';

type OutboxSyncTrigger = () => Promise<void> | void;

let outboxSyncTrigger: OutboxSyncTrigger | null = null;

/**
 * Notifies layout-level listeners (e.g. header budget alerts, hooks) that transactions or budgets changed.
 */
export function notifyDataUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
}

/**
 * Notifies UI listeners (e.g. OfflineStatusPill, useSyncStatus) that sync status or outbox counts changed.
 */
export function notifySyncStatusChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SYNC_STATUS_EVENT));
}

/**
 * Notifies listeners that a new mutation was appended to the offline outbox.
 */
export function notifyOutboxEnqueued(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OUTBOX_ENQUEUED_EVENT));
}

/**
 * Allows M3's syncManager to register an immediate client outbox replay handler
 * without creating direct module coupling from M2 services.
 */
export function registerOutboxSyncTrigger(trigger: OutboxSyncTrigger): () => void {
  outboxSyncTrigger = trigger;
  return () => {
    if (outboxSyncTrigger === trigger) {
      outboxSyncTrigger = null;
    }
  };
}

/**
 * Requests immediate outbox replay when online via the registered trigger (if any).
 */
export async function requestOutboxSync(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  if (!outboxSyncTrigger) {
    return;
  }
  try {
    await outboxSyncTrigger();
  } catch {
    // Sync errors are handled and tracked in outbox/syncManager
  }
}
