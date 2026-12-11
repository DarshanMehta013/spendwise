import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';

interface ThemeToggleProps {
  compact?: boolean;
}

/**
 * Accessible light/dark mode toggle persisted via ThemeContext.
 */
export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={compact ? 'w-9 px-0' : undefined}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[var(--sw-warning)]" strokeWidth={1.75} aria-hidden="true" />
          {!compact && <span>Light</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[var(--sw-text-primary)]" strokeWidth={1.75} aria-hidden="true" />
          {!compact && <span>Dark</span>}
        </>
      )}
    </Button>
  );
}
