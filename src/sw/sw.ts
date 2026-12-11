import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute } from 'workbox-precaching';
import type { PrecacheEntry } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import {
  handleBackgroundFetchAbort,
  handleBackgroundFetchClick,
  handleBackgroundFetchFail,
  handleBackgroundFetchSuccess,
  handlePeriodicSyncEvent,
  handleSyncEvent,
  handleTriggerSyncMessage,
} from './swHandlers';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
};

const PAGES_CACHE = 'spendwise-pages-v1';
const ASSETS_CACHE = 'spendwise-assets-v1';
const IMAGES_CACHE = 'spendwise-images-v1';
const FONTS_CACHE = 'spendwise-fonts-v1';
const FONT_CSS_CACHE = 'spendwise-font-css-v1';
const DOWNLOADS_CACHE = 'spendwise-downloads-v1';
const NAVIGATION_TIMEOUT_MS = 3000;

const KNOWN_APP_ROUTES = new Set([
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/foundation',
  '/dashboard',
  '/transactions',
  '/budgets',
  '/analytics',
  '/settings',
]);

async function matchPrecacheEntry(url: string): Promise<Response | undefined> {
  const exact = await matchPrecache(url);
  if (exact) return exact;
  return matchPrecache(url.replace(/^\//, ''));
}

function getNormalizedRouteRequest(pathname: string): Request {
  return new Request(new URL(pathname, self.location.origin).href);
}

async function fetchNavigationWithTimeout(request: Request, timeoutMs: number): Promise<Response> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fetch(request),
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => {
          reject(new Error('Navigation fetch timed out'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

async function handleNavigationRequest(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (pathname === '/offline') {
    const offlinePage = await matchPrecacheEntry('/offline.html');
    return (
      offlinePage ??
      new Response('Offline', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    );
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Navigator is offline');
    }

    const networkResponse = await fetchNavigationWithTimeout(request, NAVIGATION_TIMEOUT_MS);

    if (networkResponse.status === 200 && KNOWN_APP_ROUTES.has(pathname)) {
      const pagesCache = await caches.open(PAGES_CACHE);
      await pagesCache.put(getNormalizedRouteRequest(pathname), networkResponse.clone());
    }

    return networkResponse;
  } catch {
    const pagesCache = await caches.open(PAGES_CACHE);
    const cachedPage = await pagesCache.match(getNormalizedRouteRequest(pathname));
    if (cachedPage) {
      return cachedPage;
    }

    const offlineFallback = await matchPrecacheEntry('/offline.html');
    return (
      offlineFallback ??
      new Response('Offline', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    );
  }
}

async function cacheKnownRoute(rawPath: string): Promise<void> {
  try {
    const { pathname } = new URL(rawPath, self.location.origin);
    if (!KNOWN_APP_ROUTES.has(pathname)) {
      return;
    }

    const shell = await matchPrecacheEntry('/index.html');
    if (!shell) {
      return;
    }

    const pagesCache = await caches.open(PAGES_CACHE);
    await pagesCache.put(getNormalizedRouteRequest(pathname), shell.clone());
  } catch {
    // Ignore malformed route paths
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Register navigation route BEFORE precacheAndRoute so PrecacheRoute does not intercept `/` ahead of it.
registerRoute(
  ({ request }) => request.mode === 'navigate',
  ({ request }) => handleNavigationRequest(request),
);

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Supabase REST and Auth requests always go network-only; offline data lives in IndexedDB.
registerRoute(
  ({ url }) => url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/auth/v1/'),
  new NetworkOnly(),
);

// Self-hosted and external font binaries.
registerRoute(
  ({ request, url }) =>
    request.destination === 'font' || url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: FONTS_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 365 * 24 * 60 * 60,
      }),
    ],
  }),
);

// External font stylesheets (fallback if referenced).
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({
    cacheName: FONT_CSS_CACHE,
    plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
  }),
);

// Static scripts and stylesheets.
registerRoute(
  ({ request }) => request.destination === 'script' || request.destination === 'style',
  new CacheFirst({
    cacheName: ASSETS_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  }),
);

// Images (icons, favicons, user avatars).
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: IMAGES_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  }),
);

interface SwIncomingMessage {
  type?: string;
  path?: string;
}

self.addEventListener('message', (event) => {
  const data = (event.data ?? {}) as SwIncomingMessage;

  switch (data.type) {
    case 'SKIP_WAITING':
      event.waitUntil(self.skipWaiting());
      break;
    case 'CACHE_ROUTE':
      if (typeof data.path === 'string') {
        event.waitUntil(cacheKnownRoute(data.path));
      }
      break;
    case 'TRIGGER_SYNC':
      event.waitUntil(handleTriggerSyncMessage());
      break;
    case 'CLEAR_USER_CACHES':
      event.waitUntil(
        Promise.all([caches.delete(PAGES_CACHE), caches.delete(DOWNLOADS_CACHE)]).then(
          () => undefined,
        ),
      );
      break;
    default:
      break;
  }
});

self.addEventListener('sync', (event) => {
  event.waitUntil(handleSyncEvent(event));
});

self.addEventListener('periodicsync', (event) => {
  event.waitUntil(handlePeriodicSyncEvent(event));
});

self.addEventListener('backgroundfetchsuccess', (event) => {
  event.waitUntil(handleBackgroundFetchSuccess(event));
});

self.addEventListener('backgroundfetchfail', (event) => {
  event.waitUntil(handleBackgroundFetchFail(event));
});

self.addEventListener('backgroundfetchabort', (event) => {
  event.waitUntil(handleBackgroundFetchAbort(event));
});

self.addEventListener('backgroundfetchclick', (event) => {
  event.waitUntil(handleBackgroundFetchClick(event));
});
