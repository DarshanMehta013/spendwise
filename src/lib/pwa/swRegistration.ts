export const KNOWN_APP_ROUTES = new Set<string>([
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

export const BACKGROUND_SYNC_TAG = 'spendwise-sync-outbox';

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

function isSwSupported(): boolean {
  return (
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator
  );
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isSwSupported()) {
    return null;
  }

  if (registrationPromise) {
    return registrationPromise;
  }

  registrationPromise = (async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });

      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            installing.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (navigator.onLine) {
          void cacheRoute(window.location.pathname);
        }
      });

      return registration;
    } catch {
      return null;
    }
  })();

  return registrationPromise;
}

export async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!isSwSupported()) {
    return null;
  }

  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (!existing) {
      return null;
    }
    if (existing.active) {
      return existing;
    }
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function postMessageToSw(message: Record<string, unknown>): Promise<boolean> {
  if (!isSwSupported()) {
    return false;
  }

  try {
    const controller = navigator.serviceWorker.controller;
    if (controller) {
      controller.postMessage(message);
      return true;
    }

    const registration = await getServiceWorkerRegistration();
    const target = registration?.active;
    if (!target) {
      return false;
    }

    target.postMessage(message);
    return true;
  } catch {
    return false;
  }
}

export async function cacheRoute(path: string): Promise<void> {
  if (!isSwSupported() || !navigator.onLine) {
    return;
  }

  try {
    const { pathname } = new URL(path, window.location.origin);
    if (!KNOWN_APP_ROUTES.has(pathname)) {
      return;
    }
    await postMessageToSw({ type: 'CACHE_ROUTE', path: pathname });
  } catch {
    // Ignore invalid paths
  }
}

export async function triggerBackgroundSync(): Promise<boolean> {
  if (!isSwSupported()) {
    return false;
  }

  try {
    const registration = await getServiceWorkerRegistration();
    if (registration && 'sync' in registration && registration.sync) {
      await registration.sync.register(BACKGROUND_SYNC_TAG);
      return true;
    }
  } catch {
    // Fall back to direct SW message below
  }

  return postMessageToSw({ type: 'TRIGGER_SYNC' });
}

export async function clearSwUserCaches(): Promise<void> {
  await postMessageToSw({ type: 'CLEAR_USER_CACHES' });
}
