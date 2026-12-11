import type { BackgroundFetchRecord } from '@/types/pwa';
import {
  deleteRecord,
  getAllByIndex,
  getRecord,
  openDb,
  putRecord,
  transactionDone,
} from './db';
import { IDB_STORES } from './schema';

export async function putDownloadRecord(
  record: BackgroundFetchRecord,
): Promise<void> {
  await putRecord(IDB_STORES.downloads, record);
}

export async function getDownloadRecord(
  id: string,
): Promise<BackgroundFetchRecord | null> {
  const record = await getRecord<BackgroundFetchRecord>(IDB_STORES.downloads, id);
  return record ?? null;
}

export async function listUserDownloads(
  userId: string,
): Promise<BackgroundFetchRecord[]> {
  const records = await getAllByIndex<BackgroundFetchRecord>(
    IDB_STORES.downloads,
    'by_userId',
    userId,
  );
  return records.sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateDownloadRecord(
  id: string,
  partial: Partial<Omit<BackgroundFetchRecord, 'id'>>,
): Promise<BackgroundFetchRecord | null> {
  const db = await openDb();
  const tx = db.transaction(IDB_STORES.downloads, 'readwrite');
  const store = tx.objectStore(IDB_STORES.downloads);
  const req = store.get(id);

  let updated: BackgroundFetchRecord | null = null;

  req.onsuccess = () => {
    const existing = req.result as BackgroundFetchRecord | undefined;
    if (!existing) return;
    updated = {
      ...existing,
      ...partial,
      id: existing.id,
    };
    store.put(updated);
  };

  await transactionDone(tx);
  return updated;
}

export async function deleteDownloadRecord(id: string): Promise<void> {
  await deleteRecord(IDB_STORES.downloads, id);
}
