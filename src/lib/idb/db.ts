import type { SyncMetaRecord } from '@/types/pwa';
import {
  IDB_NAME,
  IDB_STORES,
  IDB_VERSION,
  SYNC_META_KEYS,
  type IdbStoreName,
} from './schema';

let dbPromise: Promise<IDBDatabase> | null = null;

function ensureIndexedDb(): IDBFactory {
  const idb = globalThis.indexedDB;
  if (!idb) {
    throw new Error('IndexedDB is not available in this environment.');
  }
  return idb;
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

export function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function createObjectStores(db: IDBDatabase): void {
  if (!db.objectStoreNames.contains(IDB_STORES.transactions)) {
    const store = db.createObjectStore(IDB_STORES.transactions, { keyPath: 'id' });
    store.createIndex('by_userId', 'userId', { unique: false });
    store.createIndex('by_user_date', ['userId', 'transactionDate'], { unique: false });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.budgets)) {
    const store = db.createObjectStore(IDB_STORES.budgets, { keyPath: 'id' });
    store.createIndex('by_userId', 'userId', { unique: false });
    store.createIndex('by_user_month', ['userId', 'month'], { unique: false });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.profiles)) {
    db.createObjectStore(IDB_STORES.profiles, { keyPath: 'id' });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.outbox)) {
    const store = db.createObjectStore(IDB_STORES.outbox, {
      keyPath: 'clientMutationId',
    });
    store.createIndex('by_userId', 'userId', { unique: false });
    store.createIndex('by_status', 'status', { unique: false });
    store.createIndex('by_createdAt', 'createdAt', { unique: false });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.idMappings)) {
    const store = db.createObjectStore(IDB_STORES.idMappings, { keyPath: 'tempId' });
    store.createIndex('by_userId', 'userId', { unique: false });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.syncMeta)) {
    db.createObjectStore(IDB_STORES.syncMeta, { keyPath: 'key' });
  }

  if (!db.objectStoreNames.contains(IDB_STORES.downloads)) {
    const store = db.createObjectStore(IDB_STORES.downloads, { keyPath: 'id' });
    store.createIndex('by_userId', 'userId', { unique: false });
  }
}

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = ensureIndexedDb().open(IDB_NAME, IDB_VERSION);
    } catch (error) {
      dbPromise = null;
      reject(error);
      return;
    }

    request.onupgradeneeded = () => {
      createObjectStores(request.result);
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB'));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB open blocked by another connection'));
    };
  });

  return dbPromise;
}

export async function closeDb(): Promise<void> {
  if (!dbPromise) return;
  try {
    const db = await dbPromise;
    db.close();
  } catch {
    // Ignore errors closing failed connections
  } finally {
    dbPromise = null;
  }
}

export async function getRecord<T>(
  storeName: IdbStoreName,
  key: IDBValidKey,
): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  const result = await requestToPromise(store.get(key));
  await transactionDone(tx);
  return result as T | undefined;
}

export async function getAllRecords<T>(storeName: IdbStoreName): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  const store = tx.objectStore(storeName);
  const result = await requestToPromise(store.getAll());
  await transactionDone(tx);
  return (result ?? []) as T[];
}

export async function getAllByIndex<T>(
  storeName: IdbStoreName,
  indexName: string,
  query: IDBValidKey | IDBKeyRange,
): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  const index = tx.objectStore(storeName).index(indexName);
  const result = await requestToPromise(index.getAll(query));
  await transactionDone(tx);
  return (result ?? []) as T[];
}

export async function putRecord<T>(storeName: IdbStoreName, value: T): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).put(value);
  await transactionDone(tx);
}

export async function putManyRecords<T>(
  storeName: IdbStoreName,
  values: T[],
): Promise<void> {
  if (values.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  for (const value of values) {
    store.put(value);
  }
  await transactionDone(tx);
}

export async function deleteRecord(
  storeName: IdbStoreName,
  key: IDBValidKey,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).delete(key);
  await transactionDone(tx);
}

export async function deleteManyRecords(
  storeName: IdbStoreName,
  keys: IDBValidKey[],
): Promise<void> {
  if (keys.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  for (const key of keys) {
    store.delete(key);
  }
  await transactionDone(tx);
}

export async function getSyncMeta<T>(key: string): Promise<T | null> {
  const record = await getRecord<SyncMetaRecord<T>>(IDB_STORES.syncMeta, key);
  return record ? record.value : null;
}

export async function setSyncMeta<T>(key: string, value: T): Promise<void> {
  const record: SyncMetaRecord<T> = {
    key,
    value,
    updatedAt: Date.now(),
  };
  await putRecord(IDB_STORES.syncMeta, record);
}

export async function deleteSyncMeta(key: string): Promise<void> {
  await deleteRecord(IDB_STORES.syncMeta, key);
}

function deleteByUserIndex(
  store: IDBObjectStore,
  userId: string,
): void {
  const index = store.index('by_userId');
  const cursorReq = index.openKeyCursor(IDBKeyRange.only(userId));
  cursorReq.onsuccess = () => {
    const cursor = cursorReq.result;
    if (!cursor) return;
    store.delete(cursor.primaryKey);
    cursor.continue();
  };
}

export async function clearUserOfflineData(userId: string): Promise<void> {
  const db = await openDb();
  const storeNames: IdbStoreName[] = [
    IDB_STORES.transactions,
    IDB_STORES.budgets,
    IDB_STORES.profiles,
    IDB_STORES.outbox,
    IDB_STORES.idMappings,
    IDB_STORES.downloads,
    IDB_STORES.syncMeta,
  ];
  const tx = db.transaction(storeNames, 'readwrite');

  deleteByUserIndex(tx.objectStore(IDB_STORES.transactions), userId);
  deleteByUserIndex(tx.objectStore(IDB_STORES.budgets), userId);
  tx.objectStore(IDB_STORES.profiles).delete(userId);
  deleteByUserIndex(tx.objectStore(IDB_STORES.outbox), userId);
  deleteByUserIndex(tx.objectStore(IDB_STORES.idMappings), userId);
  deleteByUserIndex(tx.objectStore(IDB_STORES.downloads), userId);

  const syncMetaStore = tx.objectStore(IDB_STORES.syncMeta);
  syncMetaStore.delete(SYNC_META_KEYS.authSession);
  syncMetaStore.delete(SYNC_META_KEYS.lastUserSnapshot);
  syncMetaStore.delete(SYNC_META_KEYS.lastPeriodicSync);
  syncMetaStore.delete(SYNC_META_KEYS.lastSyncedAt);
  syncMetaStore.delete(SYNC_META_KEYS.syncLock);

  await transactionDone(tx);
}
