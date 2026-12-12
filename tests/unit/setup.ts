import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, vi } from 'vitest';

async function clearAllIndexedDbStores(): Promise<void> {
  if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
    return;
  }

  const dbs = await indexedDB.databases();
  await Promise.all(
    dbs
      .filter((dbInfo): dbInfo is { name: string; version: number } => Boolean(dbInfo.name))
      .map(
        (dbInfo) =>
          new Promise<void>((resolve) => {
            const req = indexedDB.open(dbInfo.name);
            req.onsuccess = () => {
              const db = req.result;
              const storeNames = Array.from(db.objectStoreNames);
              if (storeNames.length === 0) {
                db.close();
                resolve();
                return;
              }
              try {
                const tx = db.transaction(storeNames, 'readwrite');
                for (const name of storeNames) {
                  tx.objectStore(name).clear();
                }
                tx.oncomplete = () => {
                  db.close();
                  resolve();
                };
                tx.onerror = () => {
                  db.close();
                  resolve();
                };
              } catch {
                db.close();
                resolve();
              }
            };
            req.onerror = () => resolve();
          }),
      ),
  );
}

beforeEach(() => {
  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.clear();
  }
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  await clearAllIndexedDbStores();

  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.clear();
  }

  // Ensure a clean factory if a test explicitly deleted or replaced global indexedDB
  if (typeof globalThis.indexedDB === 'undefined') {
    globalThis.indexedDB = new IDBFactory();
  }
});
