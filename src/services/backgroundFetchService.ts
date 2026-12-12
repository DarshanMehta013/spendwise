import { listAllCachedBudgets } from '@/lib/idb/budgetStore';
import { getSyncMeta } from '@/lib/idb/db';
import {
  getDownloadRecord,
  listUserDownloads,
  putDownloadRecord,
} from '@/lib/idb/downloadsStore';
import { CACHE_NAMES, SYNC_META_KEYS } from '@/lib/idb/schema';
import { listCachedTransactions } from '@/lib/idb/transactionStore';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { BackgroundFetchRecord, StoredAuthSession } from '@/types/pwa';
import { notifySyncStatusChanged } from '@/utils/events';

export interface StartBackgroundArchiveFetchOptions {
  requests?: Array<Request | string>;
  title?: string;
}

export interface FinancialArchivePayload {
  exportedAt: string;
  userId: string;
  transactions: unknown[];
  budgets: unknown[];
}

export function isBackgroundFetchSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'BackgroundFetchManager' in window &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator
  );
}

async function getSwRegistration(): Promise<ServiceWorkerRegistration | null> {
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

async function resolveArchiveAuth(): Promise<{
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
} | null> {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (!error && data.session && envUrl && envKey) {
        return {
          supabaseUrl: envUrl,
          anonKey: envKey,
          accessToken: data.session.access_token,
        };
      }
    } catch {
      // Fall back to stored session
    }
  }

  const stored = await getSyncMeta<StoredAuthSession>(
    SYNC_META_KEYS.authSession,
  ).catch(() => null);

  if (stored?.supabaseUrl && stored.anonKey && stored.accessToken) {
    return {
      supabaseUrl: stored.supabaseUrl,
      anonKey: stored.anonKey,
      accessToken: stored.accessToken,
    };
  }

  return null;
}

async function buildArchiveRequests(
  userId: string,
  overrideRequests?: Array<Request | string>,
): Promise<Array<Request | string>> {
  if (overrideRequests && overrideRequests.length > 0) {
    return overrideRequests;
  }

  const auth = await resolveArchiveAuth();
  if (!auth) {
    return [];
  }

  const baseUrl = auth.supabaseUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = {
    apikey: auth.anonKey,
    Authorization: `Bearer ${auth.accessToken}`,
    Accept: 'application/json',
  };

  return [
    new Request(
      `${baseUrl}/rest/v1/transactions?user_id=eq.${encodeURIComponent(userId)}&order=transaction_date.desc`,
      { method: 'GET', headers },
    ),
    new Request(
      `${baseUrl}/rest/v1/budgets?user_id=eq.${encodeURIComponent(userId)}&order=month.desc`,
      { method: 'GET', headers },
    ),
  ];
}

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  }, 1000);
}

async function buildOfflineSnapshotPayload(
  userId: string,
): Promise<FinancialArchivePayload> {
  const [transactions, budgets] = await Promise.all([
    listCachedTransactions(userId),
    listAllCachedBudgets(userId),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    userId,
    transactions,
    budgets,
  };
}

async function fetchPayloadViaFallback(
  userId: string,
  requests: Array<Request | string>,
): Promise<{
  payload: FinancialArchivePayload;
  mode: 'fallback_fetch' | 'offline_snapshot';
}> {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  if (isOnline && requests.length > 0) {
    try {
      const responses = await Promise.all(
        requests.map((req) => fetch(req)),
      );
      if (responses.every((res) => res.ok)) {
        const parsed = await Promise.all(
          responses.map((res) => res.json() as Promise<unknown>),
        );

        if (parsed.length === 1) {
          const single = parsed[0];
          if (
            single &&
            typeof single === 'object' &&
            !Array.isArray(single) &&
            'transactions' in single &&
            'budgets' in single
          ) {
            return {
              payload: single as FinancialArchivePayload,
              mode: 'fallback_fetch',
            };
          }
          return {
            payload: {
              exportedAt: new Date().toISOString(),
              userId,
              transactions: Array.isArray(single) ? single : [],
              budgets: [],
            },
            mode: 'fallback_fetch',
          };
        }

        return {
          payload: {
            exportedAt: new Date().toISOString(),
            userId,
            transactions: Array.isArray(parsed[0]) ? parsed[0] : [],
            budgets: Array.isArray(parsed[1]) ? parsed[1] : [],
          },
          mode: 'fallback_fetch',
        };
      }
    } catch {
      // Fall back to offline IndexedDB snapshot below
    }
  }

  return {
    payload: await buildOfflineSnapshotPayload(userId),
    mode: 'offline_snapshot',
  };
}

/**
 * Starts a full financial archive download using Background Fetch API when supported
 * and online, seamlessly falling back to direct fetch or offline IndexedDB snapshot.
 */
export async function startBackgroundArchiveFetch(
  userId: string,
  options: StartBackgroundArchiveFetchOptions = {},
): Promise<BackgroundFetchRecord> {
  const now = Date.now();
  const suffix =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const fetchId = `spendwise-archive-${now}-${suffix}`;
  const dateStamp = new Date(now).toISOString().slice(0, 10);
  const filename = `spendwise-archive-${dateStamp}.json`;
  const title = options.title ?? 'SpendWise Financial Archive';

  const requests = await buildArchiveRequests(userId, options.requests);
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  if (isBackgroundFetchSupported() && isOnline && requests.length > 0) {
    const registration = await getSwRegistration();
    if (
      registration &&
      'backgroundFetch' in registration &&
      registration.backgroundFetch
    ) {
      try {
        const bgReg = await registration.backgroundFetch.fetch(
          fetchId,
          requests,
          {
            title,
            icons: [
              {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
              },
            ],
            downloadTotal: 64 * 1024,
          },
        );

        const record: BackgroundFetchRecord = {
          id: fetchId,
          userId,
          title,
          filename,
          mimeType: 'application/json',
          cacheKeys: [],
          status: 'in_progress',
          mode: 'background_fetch',
          downloadedBytes: bgReg.downloaded ?? 0,
          totalBytes: bgReg.downloadTotal ?? 0,
          createdAt: now,
          completedAt: null,
          error: null,
        };

        await putDownloadRecord(record);
        notifySyncStatusChanged();
        return record;
      } catch {
        // Fall through to direct fetch / offline snapshot fallback
      }
    }
  }

  const { payload, mode } = await fetchPayloadViaFallback(userId, requests);
  const jsonText = JSON.stringify(payload, null, 2);
  const byteLength = new TextEncoder().encode(jsonText).byteLength;
  const cacheKey = `/__spendwise_downloads__/${fetchId}/0`;
  const cacheKeys: string[] = [];

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_NAMES.downloads);
      await cache.put(
        cacheKey,
        new Response(jsonText, {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      cacheKeys.push(cacheKey);
    } catch {
      // Cache storage unavailable
    }
  }

  const completedRecord: BackgroundFetchRecord = {
    id: fetchId,
    userId,
    title,
    filename,
    mimeType: 'application/json',
    cacheKeys,
    status: 'completed',
    mode,
    downloadedBytes: byteLength,
    totalBytes: byteLength,
    createdAt: now,
    completedAt: Date.now(),
    error: null,
  };

  await putDownloadRecord(completedRecord);
  triggerFileDownload(jsonText, filename, 'application/json');
  notifySyncStatusChanged();

  return completedRecord;
}

/**
 * Reads a completed archive from Cache Storage `spendwise-downloads-v1`,
 * merges multi-endpoint responses if needed, and triggers a client file download.
 */
export async function saveCachedArchive(id: string): Promise<boolean> {
  const record = await getDownloadRecord(id);
  if (
    !record ||
    record.status !== 'completed' ||
    record.cacheKeys.length === 0 ||
    typeof caches === 'undefined'
  ) {
    return false;
  }

  try {
    const cache = await caches.open(CACHE_NAMES.downloads);

    if (record.cacheKeys.length === 1) {
      const response = await cache.match(record.cacheKeys[0]);
      if (!response) return false;
      const text = await response.text();
      triggerFileDownload(text, record.filename, record.mimeType);
      return true;
    }

    const responses = await Promise.all(
      record.cacheKeys.map((key) => cache.match(key)),
    );
    if (responses.some((res) => !res)) {
      return false;
    }

    const parsedParts = await Promise.all(
      responses.map((res) => (res as Response).json() as Promise<unknown>),
    );

    const archive: FinancialArchivePayload = {
      exportedAt: new Date(
        record.completedAt ?? record.createdAt,
      ).toISOString(),
      userId: record.userId,
      transactions: Array.isArray(parsedParts[0]) ? parsedParts[0] : [],
      budgets: Array.isArray(parsedParts[1]) ? parsedParts[1] : [],
    };

    triggerFileDownload(
      JSON.stringify(archive, null, 2),
      record.filename,
      record.mimeType,
    );
    return true;
  } catch {
    return false;
  }
}

export async function listArchiveDownloads(
  userId: string,
): Promise<BackgroundFetchRecord[]> {
  return listUserDownloads(userId);
}
