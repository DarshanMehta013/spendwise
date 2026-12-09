import { supabase } from '@/lib/supabase';
import type {
  ApiResult,
  CurrencyCode,
  DateFormatPattern,
  ThemeMode,
  UserPreferences,
  UserProfile,
} from '@/types';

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
 * Fetches the authenticated user's own profile row (enforced by RLS).
 */
export async function getOwnProfile(
  userId: string,
): Promise<ApiResult<UserProfile>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data ? mapProfileRow(data) : null, error: null };
}

/**
 * Updates the authenticated user's own profile display name and avatar URL.
 */
export async function updateOwnProfile(
  userId: string,
  updates: { fullName: string | null; avatarUrl: string | null },
): Promise<ApiResult<UserProfile>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.fullName,
      avatar_url: updates.avatarUrl,
    })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single<ProfileRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: mapProfileRow(data), error: null };
}

/**
 * Updates the authenticated user's application and dashboard preferences.
 */
export async function updateOwnPreferences(
  userId: string,
  preferences: UserPreferences,
): Promise<ApiResult<UserProfile>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      default_currency: preferences.defaultCurrency,
      date_format: preferences.dateFormat,
      theme_preference: preferences.themePreference,
      show_budget_overview: preferences.showBudgetOverview,
      show_recent_transactions: preferences.showRecentTransactions,
    })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single<ProfileRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: mapProfileRow(data), error: null };
}

/**
 * Permanently deletes the authenticated user's account via secure server-side RPC.
 */
export async function deleteOwnAccount(): Promise<ApiResult<null>> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { error } = await supabase.rpc('delete_own_account');

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: null, error: null };
}
