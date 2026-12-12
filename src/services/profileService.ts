import { enqueueMutation } from '@/lib/idb/outboxStore';
import {
  getCachedProfile,
  updateCachedProfilePartial,
  upsertCachedProfile,
} from '@/lib/idb/profileStore';
import { triggerBackgroundSync } from '@/lib/pwa/swRegistration';
import { supabase } from '@/lib/supabase';
import { isNetworkError } from '@/services/transactionService';
import type {
  ApiResult,
  CurrencyCode,
  DateFormatPattern,
  ThemeMode,
  UserPreferences,
  UserProfile,
} from '@/types';
import {
  notifyOutboxEnqueued,
  notifySyncStatusChanged,
  requestOutboxSync,
} from '@/utils/events';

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

const PROFILE_COLUMNS =
  'id, email, full_name, avatar_url, default_currency, date_format, theme_preference, show_budget_overview, show_recent_transactions, created_at, updated_at';

function isNavigatorOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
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

/**
 * Fetches the authenticated user's own profile row (enforced by RLS),
 * preserving pending local updates and falling back to IndexedDB offline.
 */
export async function getOwnProfile(
  userId: string,
): Promise<ApiResult<UserProfile>> {
  if (!supabase || !isNavigatorOnline()) {
    const cached = await getCachedProfile(userId);
    return { data: cached, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle<ProfileRow>();

    if (error) {
      if (isNetworkError(error)) {
        const cached = await getCachedProfile(userId);
        return { data: cached, error: null };
      }
      return { data: null, error: error.message };
    }

    if (!data) {
      const cached = await getCachedProfile(userId);
      return { data: cached, error: null };
    }

    const merged = await upsertCachedProfile(mapProfileRow(data));
    return { data: merged, error: null };
  } catch (err) {
    if (isNetworkError(err)) {
      const cached = await getCachedProfile(userId);
      return { data: cached, error: null };
    }
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Unable to load profile.',
    };
  }
}

/**
 * Optimistically updates the authenticated user's own profile display name and avatar URL
 * in IndexedDB and queues an outbox mutation.
 */
export async function updateOwnProfile(
  userId: string,
  updates: { fullName: string | null; avatarUrl: string | null },
): Promise<ApiResult<UserProfile>> {
  const previous = await getCachedProfile(userId);

  const updated = await updateCachedProfilePartial(
    userId,
    {
      fullName: updates.fullName,
      avatarUrl: updates.avatarUrl,
    },
    { syncStatus: 'pending_update' },
  );

  await enqueueMutation({
    userId,
    entityType: 'profile',
    operation: 'update',
    entityId: userId,
    payload: {
      full_name: updates.fullName,
      avatar_url: updates.avatarUrl,
    },
    previousSnapshot: previous
      ? ({ ...previous } as unknown as Record<string, unknown>)
      : null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: updated, error: null };
}

/**
 * Optimistically updates the authenticated user's preferences in IndexedDB immediately
 * (before refreshProfile() runs) and queues an outbox mutation.
 */
export async function updateOwnPreferences(
  userId: string,
  preferences: UserPreferences,
): Promise<ApiResult<UserProfile>> {
  const previous = await getCachedProfile(userId);

  const updated = await updateCachedProfilePartial(
    userId,
    {
      defaultCurrency: preferences.defaultCurrency,
      dateFormat: preferences.dateFormat,
      themePreference: preferences.themePreference,
      showBudgetOverview: preferences.showBudgetOverview,
      showRecentTransactions: preferences.showRecentTransactions,
    },
    { syncStatus: 'pending_update' },
  );

  await enqueueMutation({
    userId,
    entityType: 'preferences',
    operation: 'update',
    entityId: userId,
    payload: {
      default_currency: preferences.defaultCurrency,
      date_format: preferences.dateFormat,
      theme_preference: preferences.themePreference,
      show_budget_overview: preferences.showBudgetOverview,
      show_recent_transactions: preferences.showRecentTransactions,
    },
    previousSnapshot: previous
      ? ({ ...previous } as unknown as Record<string, unknown>)
      : null,
  });

  notifySyncStatusChanged();
  notifyOutboxEnqueued();
  void requestOutboxSync();
  void triggerBackgroundSync();

  return { data: updated, error: null };
}

/**
 * Permanently deletes the authenticated user's account via secure server-side RPC.
 */
export async function deleteOwnAccount(): Promise<ApiResult<null>> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      data: null,
      error: 'Account deletion requires an active internet connection.',
    };
  }

  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  try {
    const { error } = await supabase.rpc('delete_own_account');

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: null, error: null };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err.message
          : 'Account deletion requires an active internet connection.',
    };
  }
}
