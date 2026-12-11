import {
  createContext,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import type { ResolvedTheme, ThemeMode } from '@/types';

const THEME_STORAGE_KEY = 'spendwise-theme';

export interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Provides light-only theme state (Warm Cream / Ink Black / Deep Burgundy).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
  }, []);

  const setTheme = useCallback((_mode: ThemeMode) => {
    document.documentElement.classList.remove('dark');
  }, []);

  const toggleTheme = useCallback(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme: 'light', resolvedTheme: 'light', setTheme, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
