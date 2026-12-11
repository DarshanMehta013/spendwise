import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { updateOwnPreferences } from '@/services/profileService';
import type {
  CurrencyCode,
  DateFormatPattern,
  ThemeMode,
  UserPreferences,
} from '@/types';
import { setActiveFormatPreferences } from '@/utils/format';

const PREFS_STORAGE_KEY = 'spendwise-preferences';

const DEFAULT_PREFERENCES: UserPreferences = {
  defaultCurrency: 'INR',
  dateFormat: 'MMM d, yyyy',
  themePreference: 'light',
  showBudgetOverview: true,
  showRecentTransactions: true,
};

export interface PreferencesContextValue {
  preferences: UserPreferences;
  savePreferences: (next: UserPreferences) => Promise<{ error: string | null }>;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(
  null,
);

function loadStoredPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      defaultCurrency: parsed.defaultCurrency ?? DEFAULT_PREFERENCES.defaultCurrency,
      dateFormat: parsed.dateFormat ?? DEFAULT_PREFERENCES.dateFormat,
      themePreference: parsed.themePreference ?? DEFAULT_PREFERENCES.themePreference,
      showBudgetOverview:
        parsed.showBudgetOverview ?? DEFAULT_PREFERENCES.showBudgetOverview,
      showRecentTransactions:
        parsed.showRecentTransactions ??
        DEFAULT_PREFERENCES.showRecentTransactions,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function persistLocalPreferences(next: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { user, profile, refreshProfile } = useAuth();
  const { setTheme } = useTheme();
  const [preferences, setPreferences] = useState<UserPreferences>(
    loadStoredPreferences,
  );

  // Sync from profile (IDB-backed when offline, Supabase-backed when online)
  useEffect(() => {
    if (!profile) return;
    const synced: UserPreferences = {
      defaultCurrency: (profile.defaultCurrency as CurrencyCode) ?? 'INR',
      dateFormat: (profile.dateFormat as DateFormatPattern) ?? 'MMM d, yyyy',
      themePreference: (profile.themePreference as ThemeMode) ?? 'system',
      showBudgetOverview: profile.showBudgetOverview,
      showRecentTransactions: profile.showRecentTransactions,
    };
    setPreferences(synced);
    setTheme(synced.themePreference);
    persistLocalPreferences(synced);
  }, [profile, setTheme]);

  // Keep imperative formatters synchronously in sync during render and updates
  setActiveFormatPreferences({
    currency: preferences.defaultCurrency,
    dateFormat: preferences.dateFormat,
  });

  useEffect(() => {
    setActiveFormatPreferences({
      currency: preferences.defaultCurrency,
      dateFormat: preferences.dateFormat,
    });
  }, [preferences.defaultCurrency, preferences.dateFormat]);

  const savePreferences = useCallback(
    async (next: UserPreferences): Promise<{ error: string | null }> => {
      setPreferences(next);
      setTheme(next.themePreference);
      setActiveFormatPreferences({
        currency: next.defaultCurrency,
        dateFormat: next.dateFormat,
      });
      persistLocalPreferences(next);

      if (!user) {
        return { error: null };
      }

      const { error } = await updateOwnPreferences(user.id, next);
      if (error) {
        return { error };
      }

      await refreshProfile();
      return { error: null };
    },
    [user, setTheme, refreshProfile],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({ preferences, savePreferences }),
    [preferences, savePreferences],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}
