import { setSyncMeta } from '@/lib/idb/db';
import {
  getDownloadRecord,
  putDownloadRecord,
  updateDownloadRecord,
} from '@/lib/idb/downloadsStore';
import {
  BACKGROUND_SYNC_TAG,
  CACHE_NAMES,
  PERIODIC_SYNC_TAG,
  SYNC_BROADCAST_CHANNEL,
  SYNC_META_KEYS,
} from '@/lib/idb/schema';
import {
  flushOutbox,
  refreshPeriodicDataInWorker,
} from '@/lib/pwa/syncEngine';
import type { SwSyncBroadcastMessage } from '@/types/pwa';

declare const self: ServiceWorkerGlobalScope;

async function broadcastSyncMessage(
  message: SwSyncBroadcastMessage,
): Promise<void> {
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(SYNC_BROADCAST_CHANNEL);
      channel.postMessage(message);
      channel.close();
      return;
    } catch {
      // Fall back to postMessage on window clients below
    }
  }

  if (typeof self !== 'undefined' && self.clients) {
    const clients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    for (const client of clients) {
      client.postMessage(message);
    }
  }
}

async function processSyncResult(
  result: Awaited<ReturnType<typeof flushOutbox>>,
): Promise<void> {
  if (result.skippedDueToLock) {
    return;
  }

  const timestamp = Date.now();
  if (result.syncedCount > 0) {
    await setSyncMeta(SYNC_META_KEYS.lastSyncedAt, timestamp);
  }

  for (const failedItem of result.permanentErrors) {
    await broadcastSyncMessage({
      type: 'SYNC_ITEM_FAILED',
      clientMutationId: failedItem.clientMutationId,
      error: failedItem.error,
    });
  }

  if (result.authRequired) {
    await broadcastSyncMessage({ type: 'SYNC_AUTH_REQUIRED' });
    return;
  }

  if (result.syncedCount > 0 || result.failedCount > 0) {
    await broadcastSyncMessage({
      type: 'SYNC_COMPLETED',
      syncedCount: result.syncedCount,
      failedCount: result.failedCount,
      timestamp,
    });
  }
}

export async function handleSyncEvent(event: SyncEvent): Promise<void> {
  if (event.tag !== BACKGROUND_SYNC_TAG) {
    return;
  }

  const result = await flushOutbox({ ownerId: 'sw-sync' });
  await processSyncResult(result);

  if (result.transientError && !result.authRequired) {
    throw new Error(result.transientError);
  }
}

export async function handleTriggerSyncMessage(): Promise<void> {
  try {
    const result = await flushOutbox({ ownerId: 'sw-message-sync' });
    await processSyncResult(result);
  } catch {
    // Message-triggered sync never throws unhandled rejections
  }
}

export async function handlePeriodicSyncEvent(
  event: PeriodicSyncEvent,
): Promise<void> {
  if (event.tag !== PERIODIC_SYNC_TAG) {
    return;
  }

  const result = await refreshPeriodicDataInWorker();
  if (result.refreshed) {
    await broadcastSyncMessage({
      type: 'PERIODIC_SYNC_COMPLETED',
      timestamp: result.timestamp,
    });
  }
}

async function measureResponseBytes(response: Response): Promise<number> {
  const headerLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(headerLength) && headerLength > 0) {
    return headerLength;
  }

  try {
    const buffer = await response.clone().arrayBuffer();
    return buffer.byteLength;
  } catch {
    return 0;
  }
}

export async function handleBackgroundFetchSuccess(
  event: BackgroundFetchUpdateUIEvent,
): Promise<void> {
  const { registration } = event;
  const records = await registration.matchAll();
  const cache = await caches.open(CACHE_NAMES.downloads);
  const cacheKeys: string[] = [];
  let downloadedBytes = 0;

  for (let idx = 0; idx < records.length; idx += 1) {
    const response = await records[idx].responseReady;
    const cacheKey = `/__spendwise_downloads__/${registration.id}/${idx}`;
    await cache.put(cacheKey, response.clone());
    cacheKeys.push(cacheKey);
    downloadedBytes += await measureResponseBytes(response);
  }

  const completedAt = Date.now();
  const existing = await getDownloadRecord(registration.id);
  if (existing) {
    await updateDownloadRecord(registration.id, {
      status: 'completed',
      cacheKeys,
      downloadedBytes,
      totalBytes: downloadedBytes || registration.downloadTotal,
      completedAt,
      error: null,
    });
  } else {
    const dateStamp = new Date(completedAt).toISOString().slice(0, 10);
    await putDownloadRecord({
      id: registration.id,
      userId: 'unknown',
      title: 'SpendWise Financial Archive',
      filename: `spendwise-archive-${dateStamp}.json`,
      mimeType: 'application/json',
      cacheKeys,
      status: 'completed',
      mode: 'background_fetch',
      downloadedBytes,
      totalBytes: downloadedBytes || registration.downloadTotal,
      createdAt: completedAt,
      completedAt,
      error: null,
    });
  }

  if (typeof event.updateUI === 'function') {
    try {
      await event.updateUI({ title: 'SpendWise Archive Ready' });
    } catch {
      // Ignore UI update failures if fetch context already closed
    }
  }

  await broadcastSyncMessage({
    type: 'BACKGROUND_FETCH_SUCCESS',
    id: registration.id,
    downloadedBytes,
  });
}

export async function handleBackgroundFetchFail(
  event: BackgroundFetchUpdateUIEvent,
): Promise<void> {
  const { registration } = event;
  const error = registration.failureReason
    ? `Background fetch failed (${registration.failureReason})`
    : 'Background fetch failed';

  await updateDownloadRecord(registration.id, {
    status: 'failed',
    completedAt: Date.now(),
    error,
  });

  if (typeof event.updateUI === 'function') {
    try {
      await event.updateUI({ title: 'SpendWise Archive Failed' });
    } catch {
      // Ignore UI update failures
    }
  }

  await broadcastSyncMessage({
    type: 'BACKGROUND_FETCH_FAIL',
    id: registration.id,
    error,
  });
}

export async function handleBackgroundFetchAbort(
  event: BackgroundFetchEvent,
): Promise<void> {
  const { registration } = event;

  await updateDownloadRecord(registration.id, {
    status: 'aborted',
    completedAt: Date.now(),
    error: 'Download aborted',
  });

  await broadcastSyncMessage({
    type: 'BACKGROUND_FETCH_ABORT',
    id: registration.id,
  });
}

export async function handleBackgroundFetchClick(
  _event: BackgroundFetchEvent,
): Promise<void> {
  if (typeof self === 'undefined' || !self.clients) {
    return;
  }

  const clients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  });

  const existingClient =
    clients.find((client) => client.url.startsWith(self.location.origin)) ??
    clients[0];

  if (existingClient && 'focus' in existingClient) {
    await existingClient.focus();
    return;
  }

  if (self.clients.openWindow) {
    await self.clients.openWindow('/settings');
  }
}
