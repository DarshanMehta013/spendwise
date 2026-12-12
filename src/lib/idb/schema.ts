export const IDB_NAME = 'spendwise-offline-db';
export const IDB_VERSION = 1;

export const IDB_STORES = {
  transactions: 'transactions',
  budgets: 'budgets',
  profiles: 'profiles',
  outbox: 'outbox',
  idMappings: 'idMappings',
  syncMeta: 'syncMeta',
  downloads: 'downloads',
} as const;

export type IdbStoreName = (typeof IDB_STORES)[keyof typeof IDB_STORES];

export const CACHE_NAMES = {
  pages: 'spendwise-pages-v1',
  assets: 'spendwise-assets-v1',
  images: 'spendwise-images-v1',
  fonts: 'spendwise-fonts-v1',
  fontCss: 'spendwise-font-css-v1',
  downloads: 'spendwise-downloads-v1',
} as const;

export const BACKGROUND_SYNC_TAG = 'spendwise-sync-outbox';
export const PERIODIC_SYNC_TAG = 'spendwise-periodic-refresh';
export const SYNC_BROADCAST_CHANNEL = 'spendwise-sync';

export const SYNC_META_KEYS = {
  authSession: 'authSession',
  lastUserSnapshot: 'lastUserSnapshot',
  lastPeriodicSync: 'lastPeriodicSync',
  lastSyncedAt: 'lastSyncedAt',
  syncLock: 'syncLock',
} as const;
