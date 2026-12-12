import { getSyncMeta, setSyncMeta } from '@/lib/idb/db';
import {
  deleteCachedBudget,
  reconcileServerBudget,
  rollbackCachedBudget,
  upsertServerBudgets,
} from '@/lib/idb/budgetStore';
import {
  acquireSyncLease,
  claimNextPendingMutation,
  DEFAULT_SYNC_LEASE_TTL_MS,
  deleteOutboxMutation,
  getIdMapping,
  listUserOutbox,
  markMutationPending,
  releaseSyncLease,
  resolveEntityId,
  rewriteOutboxTempId,
  saveIdMapping,
} from '@/lib/idb/outboxStore';
import {
  markProfileSynced,
  rollbackCachedProfile,
} from '@/lib/idb/profileStore';
import { SYNC_META_KEYS } from '@/lib/idb/schema';
import {
  deleteCachedTransaction,
  reconcileServerTransaction,
  rollbackCachedTransaction,
  upsertServerTransactions,
} from '@/lib/idb/transactionStore';
import type {
  Budget,
  CurrencyCode,
  DateFormatPattern,
  ThemeMode,
  Transaction,
  TransactionType,
  UserProfile,
} from '@/types';
import type {
  OutboxEntityType,
  OutboxMutation,
  StoredAuthSession,
} from '@/types/pwa';

export interface SyncTransportResponse<T = unknown> {
  data: T | null;
  error: string | null;
  status?: number;
  code?: string;
}

export interface SyncTransport {
  createTransaction(
    payload: Record<string, unknown>,
    userId: string,
  ): Promise<SyncTransportResponse<Transaction>>;
  updateTransaction(
    id: string,
    payload: Record<string, unknown>,
    userId: string,
  ): Promise<SyncTransportResponse<Transaction>>;
  deleteTransaction(
    id: string,
    userId: string,
  ): Promise<SyncTransportResponse<null>>;
  createBudget(
    payload: Record<string, unknown>,
    userId: string,
  ): Promise<SyncTransportResponse<Budget>>;
  updateBudget(
    id: string,
    payload: Record<string, unknown>,
    userId: string,
  ): Promise<SyncTransportResponse<Budget>>;
  deleteBudget(
    id: string,
    userId: string,
  ): Promise<SyncTransportResponse<null>>;
  updateProfile(
    userId: string,
    payload: Record<string, unknown>,
  ): Promise<SyncTransportResponse<UserProfile>>;
}

export interface FlushOutboxOptions {
  ownerId?: string;
  userId?: string;
  leaseTtlMs?: number;
  authSession?: StoredAuthSession | null;
  transport?: SyncTransport;
}

export interface FlushOutboxPermanentError {
  clientMutationId: string;
  entityType: OutboxEntityType;
  entityId: string;
  error: string;
}

export interface FlushOutboxResult {
  syncedCount: number;
  failedCount: number;
  authRequired: boolean;
  skippedDueToLock: boolean;
  transientError?: string;
  permanentErrors: FlushOutboxPermanentError[];
}

export interface PeriodicRefreshResult {
  refreshed: boolean;
  timestamp: number;
}

interface TransactionRow {
  id: string;
  user_id: string;
  amount: number | string;
  type: TransactionType;
  category: string;
  transaction_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

interface BudgetRow {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number | string;
  month: string;
  created_at: string;
  updated_at: string;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  default_currency: string | null;
  date_format: string | null;
  theme_preference: string | null;
  show_budget_overview: boolean | null;
  show_recent_transactions: boolean | null;
  created_at: string;
  updated_at: string;
}

interface PostgrestErrorBody {
  message?: unknown;
  error?: unknown;
  error_description?: unknown;
  code?: unknown;
  details?: unknown;
  hint?: unknown;
}

const TRANSACTION_COLUMNS =
  'id, user_id, amount, type, category, transaction_date, note, created_at, updated_at';
const BUDGET_COLUMNS =
  'id, user_id, category, monthly_limit, month, created_at, updated_at';
const PROFILE_COLUMNS =
  'id, email, full_name, avatar_url, default_currency, date_format, theme_preference, show_budget_overview, show_recent_transactions, created_at, updated_at';

const PERMANENT_POSTGRES_CODES = new Set([
  '23505',
  '23514',
  '42501',
  '23503',
  '23502',
  '22P02',
  'PGRST116',
]);

const PERMANENT_HTTP_STATUSES = new Set([400, 403, 404, 409, 410, 422]);

function mapTransactionRow(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    transactionDate: row.transaction_date,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBudgetRow(row: BudgetRow): Budget {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    monthlyLimit: Number(row.monthly_limit),
    month: row.month,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    defaultCurrency: (row.default_currency as CurrencyCode) ?? 'INR',
    dateFormat: (row.date_format as DateFormatPattern) ?? 'MMM d, yyyy',
    themePreference: (row.theme_preference as ThemeMode) ?? 'system',
    showBudgetOverview: row.show_budget_overview ?? true,
    showRecentTransactions: row.show_recent_transactions ?? true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isNetworkErrorLike(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof TypeError) return true;

  let name = '';
  let message = '';

  if (typeof error === 'string') {
    message = error;
  } else if (typeof error === 'object') {
    const obj = error as { name?: unknown; message?: unknown };
    if (typeof obj.name === 'string') name = obj.name;
    if (typeof obj.message === 'string') message = obj.message;
  }

  const combined = `${name} ${message}`.toLowerCase();
  return (
    combined.includes('failed to fetch') ||
    combined.includes('networkerror') ||
    combined.includes('network request failed') ||
    combined.includes('load failed') ||
    combined.includes('fetch failed') ||
    combined.includes('err_internet_disconnected') ||
    combined.includes('err_network') ||
    combined.includes('network connection was lost')
  );
}

type ErrorClassification = 'auth' | 'transient' | 'permanent';

function classifyError(
  status?: number,
  code?: string,
  message?: string | null,
  rawError?: unknown,
): ErrorClassification {
  if (status === 401) {
    return 'auth';
  }

  if (code && PERMANENT_POSTGRES_CODES.has(code)) {
    return 'permanent';
  }

  if (status !== undefined) {
    if (status === 408 || status === 429 || status >= 500) {
      return 'transient';
    }
    if (PERMANENT_HTTP_STATUSES.has(status) || (status >= 400 && status < 500)) {
      return 'permanent';
    }
  }

  if (isNetworkErrorLike(rawError) || isNetworkErrorLike(message)) {
    return 'transient';
  }

  const normalizedMessage = (message ?? '').toLowerCase();
  if (
    normalizedMessage.includes('jwt expired') ||
    normalizedMessage.includes('invalid jwt') ||
    normalizedMessage.includes('unauthorized')
  ) {
    return 'auth';
  }

  for (const pgCode of PERMANENT_POSTGRES_CODES) {
    if (normalizedMessage.includes(pgCode.toLowerCase())) {
      return 'permanent';
    }
  }

  return 'transient';
}

function isValidAuthSession(
  session: StoredAuthSession | null | undefined,
): session is StoredAuthSession {
  return Boolean(
    session &&
      session.supabaseUrl &&
      session.anonKey &&
      session.accessToken &&
      session.userId,
  );
}

function buildRestHeaders(
  session: StoredAuthSession,
  preferRepresentation = false,
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: session.anonKey,
    Authorization: `Bearer ${session.accessToken}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (preferRepresentation) {
    headers.Prefer = 'return=representation';
  }
  return headers;
}

async function parseErrorResponse(response: Response): Promise<{
  message: string;
  code?: string;
}> {
  const fallback = `Request failed with status ${response.status}`;
  try {
    const text = await response.text();
    if (!text) {
      return { message: fallback };
    }
    const parsed = JSON.parse(text) as PostgrestErrorBody;
    const message =
      (typeof parsed.message === 'string' && parsed.message) ||
      (typeof parsed.error_description === 'string' && parsed.error_description) ||
      (typeof parsed.error === 'string' && parsed.error) ||
      (typeof parsed.details === 'string' && parsed.details) ||
      fallback;
    const code = typeof parsed.code === 'string' ? parsed.code : undefined;
    return { message, code };
  } catch {
    return { message: fallback };
  }
}

async function executePostgrestRequest<TRow>(
  url: string,
  init: RequestInit,
): Promise<SyncTransportResponse<TRow>> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      const parsed = await parseErrorResponse(response);
      return {
        data: null,
        error: parsed.message,
        status: response.status,
        code: parsed.code,
      };
    }

    if (response.status === 204) {
      return { data: null, error: null, status: response.status };
    }

    const text = await response.text();
    if (!text) {
      return { data: null, error: null, status: response.status };
    }

    const parsed = JSON.parse(text) as TRow | TRow[];
    const row = Array.isArray(parsed) ? parsed[0] ?? null : parsed;
    return { data: row, error: null, status: response.status };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network request failed',
    };
  }
}

export function createPostgrestSyncTransport(
  session: StoredAuthSession,
): SyncTransport {
  const baseUrl = session.supabaseUrl.replace(/\/+$/, '');

  return {
    async createTransaction(payload, userId) {
      const res = await executePostgrestRequest<TransactionRow>(
        `${baseUrl}/rest/v1/transactions?select=${encodeURIComponent(TRANSACTION_COLUMNS)}`,
        {
          method: 'POST',
          headers: buildRestHeaders(session, true),
          body: JSON.stringify({
            ...payload,
            user_id: payload.user_id ?? userId,
          }),
        },
      );
      if (res.error || !res.data) {
        return {
          data: null,
          error: res.error ?? 'Failed to create transaction',
          status: res.status,
          code: res.code,
        };
      }
      return {
        data: mapTransactionRow(res.data),
        error: null,
        status: res.status,
      };
    },

    async updateTransaction(id, payload, userId) {
      const res = await executePostgrestRequest<TransactionRow>(
        `${baseUrl}/rest/v1/transactions?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=${encodeURIComponent(TRANSACTION_COLUMNS)}`,
        {
          method: 'PATCH',
          headers: buildRestHeaders(session, true),
          body: JSON.stringify(payload),
        },
      );
      if (res.error) {
        return {
          data: null,
          error: res.error,
          status: res.status,
          code: res.code,
        };
      }
      if (!res.data) {
        return {
          data: null,
          error: 'Transaction not found',
          status: 404,
          code: 'PGRST116',
        };
      }
      return {
        data: mapTransactionRow(res.data),
        error: null,
        status: res.status,
      };
    },

    async deleteTransaction(id, userId) {
      const res = await executePostgrestRequest<null>(
        `${baseUrl}/rest/v1/transactions?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
        {
          method: 'DELETE',
          headers: buildRestHeaders(session, false),
        },
      );
      return {
        data: null,
        error: res.error,
        status: res.status,
        code: res.code,
      };
    },

    async createBudget(payload, userId) {
      const res = await executePostgrestRequest<BudgetRow>(
        `${baseUrl}/rest/v1/budgets?select=${encodeURIComponent(BUDGET_COLUMNS)}`,
        {
          method: 'POST',
          headers: buildRestHeaders(session, true),
          body: JSON.stringify({
            ...payload,
            user_id: payload.user_id ?? userId,
          }),
        },
      );
      if (res.error || !res.data) {
        return {
          data: null,
          error: res.error ?? 'Failed to create budget',
          status: res.status,
          code: res.code,
        };
      }
      return {
        data: mapBudgetRow(res.data),
        error: null,
        status: res.status,
      };
    },

    async updateBudget(id, payload, userId) {
      const res = await executePostgrestRequest<BudgetRow>(
        `${baseUrl}/rest/v1/budgets?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&select=${encodeURIComponent(BUDGET_COLUMNS)}`,
        {
          method: 'PATCH',
          headers: buildRestHeaders(session, true),
          body: JSON.stringify(payload),
        },
      );
      if (res.error) {
        return {
          data: null,
          error: res.error,
          status: res.status,
          code: res.code,
        };
      }
      if (!res.data) {
        return {
          data: null,
          error: 'Budget not found',
          status: 404,
          code: 'PGRST116',
        };
      }
      return {
        data: mapBudgetRow(res.data),
        error: null,
        status: res.status,
      };
    },

    async deleteBudget(id, userId) {
      const res = await executePostgrestRequest<null>(
        `${baseUrl}/rest/v1/budgets?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}`,
        {
          method: 'DELETE',
          headers: buildRestHeaders(session, false),
        },
      );
      return {
        data: null,
        error: res.error,
        status: res.status,
        code: res.code,
      };
    },

    async updateProfile(userId, payload) {
      const res = await executePostgrestRequest<ProfileRow>(
        `${baseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=${encodeURIComponent(PROFILE_COLUMNS)}`,
        {
          method: 'PATCH',
          headers: buildRestHeaders(session, true),
          body: JSON.stringify(payload),
        },
      );
      if (res.error) {
        return {
          data: null,
          error: res.error,
          status: res.status,
          code: res.code,
        };
      }
      if (!res.data) {
        return {
          data: null,
          error: 'Profile not found',
          status: 404,
          code: 'PGRST116',
        };
      }
      return {
        data: mapProfileRow(res.data),
        error: null,
        status: res.status,
      };
    },
  };
}

async function rollbackMutation(
  mutation: OutboxMutation,
  resolvedId: string,
): Promise<void> {
  switch (mutation.entityType) {
    case 'transaction': {
      await rollbackCachedTransaction(
        mutation.entityId,
        mutation.previousSnapshot,
      );
      if (resolvedId !== mutation.entityId && !mutation.previousSnapshot) {
        await deleteCachedTransaction(resolvedId);
      }
      break;
    }
    case 'budget': {
      await rollbackCachedBudget(mutation.entityId, mutation.previousSnapshot);
      if (resolvedId !== mutation.entityId && !mutation.previousSnapshot) {
        await deleteCachedBudget(resolvedId);
      }
      break;
    }
    case 'profile':
    case 'preferences': {
      await rollbackCachedProfile(mutation.userId, mutation.previousSnapshot);
      break;
    }
  }
}

async function executeMutation(
  mutation: OutboxMutation,
  transport: SyncTransport,
): Promise<{
  status: 'synced' | 'skipped_duplicate' | 'error';
  errorMessage?: string;
  errorStatus?: number;
  errorCode?: string;
  rawError?: unknown;
}> {
  try {
    if (mutation.operation === 'create') {
      const tempId = mutation.tempId ?? mutation.entityId;
      if (tempId.startsWith('temp-')) {
        const existingMapping = await getIdMapping(tempId);
        if (existingMapping) {
          await rewriteOutboxTempId(tempId, existingMapping.serverId);
          await deleteOutboxMutation(mutation.clientMutationId);
          return { status: 'skipped_duplicate' };
        }
      }

      if (mutation.entityType === 'transaction') {
        const res = await transport.createTransaction(
          mutation.payload,
          mutation.userId,
        );
        if (res.error || !res.data) {
          return {
            status: 'error',
            errorMessage: res.error ?? 'Failed to create transaction',
            errorStatus: res.status,
            errorCode: res.code,
          };
        }

        await reconcileServerTransaction(tempId, res.data);
        if (tempId.startsWith('temp-')) {
          await saveIdMapping({
            tempId,
            serverId: res.data.id,
            entityType: 'transaction',
            userId: mutation.userId,
            createdAt: Date.now(),
          });
          await rewriteOutboxTempId(tempId, res.data.id);
        }
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }

      if (mutation.entityType === 'budget') {
        const res = await transport.createBudget(
          mutation.payload,
          mutation.userId,
        );
        if (res.error || !res.data) {
          return {
            status: 'error',
            errorMessage: res.error ?? 'Failed to create budget',
            errorStatus: res.status,
            errorCode: res.code,
          };
        }

        await reconcileServerBudget(tempId, res.data);
        if (tempId.startsWith('temp-')) {
          await saveIdMapping({
            tempId,
            serverId: res.data.id,
            entityType: 'budget',
            userId: mutation.userId,
            createdAt: Date.now(),
          });
          await rewriteOutboxTempId(tempId, res.data.id);
        }
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }

      return {
        status: 'error',
        errorMessage: `Unsupported create entityType: ${mutation.entityType}`,
        errorStatus: 400,
      };
    }

    const resolvedId = await resolveEntityId(mutation.entityId);

    if (mutation.entityType === 'transaction') {
      if (mutation.operation === 'update') {
        const res = await transport.updateTransaction(
          resolvedId,
          mutation.payload,
          mutation.userId,
        );
        if (res.error || !res.data) {
          return {
            status: 'error',
            errorMessage: res.error ?? 'Failed to update transaction',
            errorStatus: res.status,
            errorCode: res.code,
          };
        }
        await reconcileServerTransaction(mutation.entityId, res.data);
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }

      if (mutation.operation === 'delete') {
        const res = await transport.deleteTransaction(
          resolvedId,
          mutation.userId,
        );
        if (res.error) {
          return {
            status: 'error',
            errorMessage: res.error,
            errorStatus: res.status,
            errorCode: res.code,
          };
        }
        await deleteCachedTransaction(resolvedId);
        if (mutation.entityId !== resolvedId) {
          await deleteCachedTransaction(mutation.entityId);
        }
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }
    }

    if (mutation.entityType === 'budget') {
      if (mutation.operation === 'update') {
        const res = await transport.updateBudget(
          resolvedId,
          mutation.payload,
          mutation.userId,
        );
        if (res.error || !res.data) {
          return {
            status: 'error',
            errorMessage: res.error ?? 'Failed to update budget',
            errorStatus: res.status,
            errorCode: res.code,
          };
        }
        await reconcileServerBudget(mutation.entityId, res.data);
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }

      if (mutation.operation === 'delete') {
        const res = await transport.deleteBudget(resolvedId, mutation.userId);
        if (res.error) {
          return {
            status: 'error',
            errorMessage: res.error,
            errorStatus: res.status,
            errorCode: res.code,
          };
        }
        await deleteCachedBudget(resolvedId);
        if (mutation.entityId !== resolvedId) {
          await deleteCachedBudget(mutation.entityId);
        }
        await deleteOutboxMutation(mutation.clientMutationId);
        return { status: 'synced' };
      }
    }

    if (
      mutation.entityType === 'profile' ||
      mutation.entityType === 'preferences'
    ) {
      const res = await transport.updateProfile(
        mutation.userId,
        mutation.payload,
      );
      if (res.error || !res.data) {
        return {
          status: 'error',
          errorMessage: res.error ?? 'Failed to update profile',
          errorStatus: res.status,
          errorCode: res.code,
        };
      }
      await deleteOutboxMutation(mutation.clientMutationId);
      const remaining = await listUserOutbox(mutation.userId);
      const hasMoreProfileOps = remaining.some(
        (m) => m.entityType === 'profile' || m.entityType === 'preferences',
      );
      if (!hasMoreProfileOps) {
        await markProfileSynced(res.data);
      }
      return { status: 'synced' };
    }

    return {
      status: 'error',
      errorMessage: `Unsupported mutation: ${mutation.entityType}.${mutation.operation}`,
      errorStatus: 400,
    };
  } catch (err) {
    const errObj =
      err && typeof err === 'object'
        ? (err as { status?: unknown; code?: unknown; message?: unknown })
        : null;
    return {
      status: 'error',
      errorMessage:
        err instanceof Error
          ? err.message
          : typeof errObj?.message === 'string'
            ? errObj.message
            : 'Sync mutation failed',
      errorStatus:
        typeof errObj?.status === 'number' ? errObj.status : undefined,
      errorCode: typeof errObj?.code === 'string' ? errObj.code : undefined,
      rawError: err,
    };
  }
}

/**
 * Flushes pending IndexedDB outbox mutations in strict FIFO order under an exclusive
 * IndexedDB lease lock. Safe to run in both Service Worker and Window contexts.
 */
export async function flushOutbox(
  options: FlushOutboxOptions = {},
): Promise<FlushOutboxResult> {
  const suffix =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;
  const leaseOwnerId = `${options.ownerId ?? 'sync-engine'}:${suffix}`;
  const leaseTtlMs = options.leaseTtlMs ?? DEFAULT_SYNC_LEASE_TTL_MS;

  const acquired = await acquireSyncLease(leaseOwnerId, leaseTtlMs);
  if (!acquired) {
    return {
      syncedCount: 0,
      failedCount: 0,
      authRequired: false,
      skippedDueToLock: true,
      permanentErrors: [],
    };
  }

  let syncedCount = 0;
  let failedCount = 0;
  let authRequired = false;
  let transientError: string | undefined;
  const permanentErrors: FlushOutboxPermanentError[] = [];

  try {
    const storedAuth =
      options.authSession !== undefined
        ? options.authSession
        : await getSyncMeta<StoredAuthSession>(SYNC_META_KEYS.authSession);

    let transport = options.transport;
    if (!transport && isValidAuthSession(storedAuth)) {
      transport = createPostgrestSyncTransport(storedAuth);
    }

    const targetUserId = options.userId ?? storedAuth?.userId;

    while (true) {
      const mutation = await claimNextPendingMutation(targetUserId, leaseTtlMs);
      if (!mutation) {
        break;
      }

      if (!transport) {
        await markMutationPending(
          mutation.clientMutationId,
          'Authentication required',
          false,
        );
        authRequired = true;
        break;
      }

      const outcome = await executeMutation(mutation, transport);

      if (outcome.status === 'synced') {
        syncedCount += 1;
        continue;
      }

      if (outcome.status === 'skipped_duplicate') {
        continue;
      }

      const message = outcome.errorMessage ?? 'Sync failed';
      const classification = classifyError(
        outcome.errorStatus,
        outcome.errorCode,
        message,
        outcome.rawError,
      );

      if (classification === 'auth') {
        await markMutationPending(
          mutation.clientMutationId,
          'Authentication required',
          false,
        );
        authRequired = true;
        break;
      }

      if (classification === 'transient') {
        await markMutationPending(mutation.clientMutationId, message, true);
        transientError = message;
        break;
      }

      const resolvedId = await resolveEntityId(mutation.entityId);
      await rollbackMutation(mutation, resolvedId);
      await deleteOutboxMutation(mutation.clientMutationId);
      failedCount += 1;
      permanentErrors.push({
        clientMutationId: mutation.clientMutationId,
        entityType: mutation.entityType,
        entityId: mutation.entityId,
        error: message,
      });
    }

    return {
      syncedCount,
      failedCount,
      authRequired,
      skippedDueToLock: false,
      transientError,
      permanentErrors,
    };
  } finally {
    await releaseSyncLease(leaseOwnerId).catch(() => undefined);
  }
}

function getCurrentMonthFirstDay(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

/**
 * Fetches latest transactions and current-month budgets from Supabase PostgREST
 * inside a Service Worker or background context and merges them into IndexedDB
 * while preserving un-synced pending local mutations.
 */
export async function refreshPeriodicDataInWorker(
  authSession?: StoredAuthSession | null,
): Promise<PeriodicRefreshResult> {
  const timestamp = Date.now();
  const session =
    authSession !== undefined
      ? authSession
      : await getSyncMeta<StoredAuthSession>(SYNC_META_KEYS.authSession);

  if (!isValidAuthSession(session)) {
    return { refreshed: false, timestamp };
  }

  const baseUrl = session.supabaseUrl.replace(/\/+$/, '');
  const monthFirstDay = getCurrentMonthFirstDay();
  const headers = buildRestHeaders(session, false);

  try {
    const [txResponse, budgetResponse] = await Promise.all([
      fetch(
        `${baseUrl}/rest/v1/transactions?select=${encodeURIComponent(TRANSACTION_COLUMNS)}&user_id=eq.${encodeURIComponent(session.userId)}&order=transaction_date.desc,created_at.desc`,
        { method: 'GET', headers },
      ),
      fetch(
        `${baseUrl}/rest/v1/budgets?select=${encodeURIComponent(BUDGET_COLUMNS)}&user_id=eq.${encodeURIComponent(session.userId)}&month=eq.${encodeURIComponent(monthFirstDay)}&order=category.asc`,
        { method: 'GET', headers },
      ),
    ]);

    if (!txResponse.ok || !budgetResponse.ok) {
      return { refreshed: false, timestamp };
    }

    const [txRows, budgetRows] = (await Promise.all([
      txResponse.json(),
      budgetResponse.json(),
    ])) as [TransactionRow[], BudgetRow[]];

    await Promise.all([
      upsertServerTransactions(
        session.userId,
        (txRows ?? []).map(mapTransactionRow),
        { replaceUserCache: true },
      ),
      upsertServerBudgets(
        session.userId,
        monthFirstDay,
        (budgetRows ?? []).map(mapBudgetRow),
      ),
    ]);

    await setSyncMeta(SYNC_META_KEYS.lastPeriodicSync, timestamp);
    return { refreshed: true, timestamp };
  } catch {
    return { refreshed: false, timestamp };
  }
}
