import { toast } from 'sonner';
import { getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import { SYNC_BROADCAST_CHANNEL, SYNC_META_KEYS } from '@/lib/idb/schema';
import { flushOutbox, type FlushOutboxResult } from '@/lib/pwa/syncEngine';
import { supabase } from '@/lib/supabase';
import type { StoredAuthSession, SwSyncBroadcastMessage } from '@/types/pwa';
import {
  notifyDataUpdated,
  notifySyncStatusChanged,
  registerOutboxSyncTrigger,
} from '@/utils/events';

let clientSyncing = false;
let inFlightClientFlush: Promise<FlushOutboxResult> | null = null;

export function isClientSyncing(): boolean {
  return clientSyncing;
}

function getSupabaseEnv(): { supabaseUrl: string; anonKey: string } {
  return {
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL?.trim() ?? '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '',
  };
}

async function resolveFreshAuthSession(): Promise<StoredAuthSession | null> {
  const existing = await getSyncMeta<StoredAuthSession>(
    SYNC_META_KEYS.authSession,
  ).catch(() => null);

  if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return existing;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (!error && data.session) {
      const { supabaseUrl, anonKey } = getSupabaseEnv();
      const fresh: StoredAuthSession = {
        supabaseUrl: supabaseUrl || existing?.supabaseUrl || '',
        anonKey: anonKey || existing?.anonKey || '',
        accessToken: data.session.access_token,
        userId: data.session.user.id,
        email: data.session.user.email ?? existing?.email ?? '',
        expiresAt:
          data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
      };
      if (fresh.supabaseUrl && fresh.anonKey && fresh.accessToken) {
        await setSyncMeta(SYNC_META_KEYS.authSession, fresh).catch(
          () => undefined,
        );
      }
      return fresh;
    }
  } catch {
    // Fall back to cached session if getSession throws offline
  }

  return existing;
}

/**
 * Replays queued IndexedDB outbox mutations from the client window context,
 * refreshing Supabase auth tokens first and notifying React hooks/UI on changes.
 */
export async function flushOutboxInClient(
  userId?: string,
): Promise<FlushOutboxResult> {
  if (inFlightClientFlush) {
    return inFlightClientFlush;
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      syncedCount: 0,
      failedCount: 0,
      authRequired: false,
      skippedDueToLock: false,
      permanentErrors: [],
    };
  }

  inFlightClientFlush = (async () => {
    clientSyncing = true;
    notifySyncStatusChanged();

    try {
      const authSession = await resolveFreshAuthSession();
      const result = await flushOutbox({
        ownerId: 'client-sync',
        userId,
        authSession,
      });

      if (result.syncedCount > 0) {
        await setSyncMeta(SYNC_META_KEYS.lastSyncedAt, Date.now()).catch(
          () => undefined,
        );
      }

      if (result.permanentErrors.length > 0) {
        for (const err of result.permanentErrors) {
          toast.error(
            err.error || 'A pending change could not be synced and was reverted.',
          );
        }
      }

      if (result.syncedCount > 0 || result.failedCount > 0) {
        notifyDataUpdated();
      }

      return result;
    } finally {
      clientSyncing = false;
      inFlightClientFlush = null;
      notifySyncStatusChanged();
    }
  })();

  return inFlightClientFlush;
}

function isSwBroadcastMessage(data: unknown): data is SwSyncBroadcastMessage {
  if (!data || typeof data !== 'object') return false;
  const type = (data as { type?: unknown }).type;
  return (
    type === 'SYNC_COMPLETED' ||
    type === 'SYNC_AUTH_REQUIRED' ||
    type === 'SYNC_ITEM_FAILED' ||
    type === 'PERIODIC_SYNC_COMPLETED' ||
    type === 'BACKGROUND_FETCH_SUCCESS' ||
    type === 'BACKGROUND_FETCH_FAIL' ||
    type === 'BACKGROUND_FETCH_ABORT'
  );
}

/**
 * Initializes client-side sync orchestration: outbox trigger registration,
 * online/visibility listeners, BroadcastChannel/SW message listeners, and startup flush.
 */
export function initSyncManager(userId?: string): () => void {
  const unregisterTrigger = registerOutboxSyncTrigger(async () => {
    await flushOutboxInClient(userId);
  });

  const handleBroadcastMessage = (msg: SwSyncBroadcastMessage) => {
    switch (msg.type) {
      case 'SYNC_COMPLETED':
        notifyDataUpdated();
        notifySyncStatusChanged();
        break;
      case 'SYNC_AUTH_REQUIRED':
        notifySyncStatusChanged();
        if (typeof navigator === 'undefined' || navigator.onLine) {
          void flushOutboxInClient(userId);
        }
        break;
      case 'SYNC_ITEM_FAILED':
        toast.error(
          msg.error || 'A pending change could not be synced and was reverted.',
        );
        notifyDataUpdated();
        notifySyncStatusChanged();
        break;
      case 'PERIODIC_SYNC_COMPLETED':
        notifyDataUpdated();
        notifySyncStatusChanged();
        break;
      case 'BACKGROUND_FETCH_SUCCESS':
        toast.success('Financial archive is ready to save.');
        notifySyncStatusChanged();
        break;
      case 'BACKGROUND_FETCH_FAIL':
        toast.error(msg.error || 'Archive download failed.');
        notifySyncStatusChanged();
        break;
      case 'BACKGROUND_FETCH_ABORT':
        notifySyncStatusChanged();
        break;
    }
  };

  const handleOnline = () => {
    notifySyncStatusChanged();
    void flushOutboxInClient(userId);
  };

  const handleOffline = () => {
    notifySyncStatusChanged();
  };

  const handleVisibilityChange = () => {
    if (
      typeof document !== 'undefined' &&
      document.visibilityState === 'visible' &&
      (typeof navigator === 'undefined' || navigator.onLine)
    ) {
      void flushOutboxInClient(userId);
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(SYNC_BROADCAST_CHANNEL);
      channel.onmessage = (event: MessageEvent) => {
        if (isSwBroadcastMessage(event.data)) {
          handleBroadcastMessage(event.data);
        }
      };
    } catch {
      channel = null;
    }
  }

  const handleSwMessage = (event: MessageEvent) => {
    if (isSwBroadcastMessage(event.data)) {
      handleBroadcastMessage(event.data);
    }
  };

  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    navigator.serviceWorker
  ) {
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
  }

  if (typeof navigator === 'undefined' || navigator.onLine) {
    void flushOutboxInClient(userId);
  }

  return () => {
    unregisterTrigger();
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (channel) {
      channel.close();
      channel = null;
    }
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      navigator.serviceWorker
    ) {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    }
  };
}
