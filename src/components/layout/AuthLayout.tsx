import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/hooks/useAuth';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Distraction-free Wise-style centered authentication shell (520px column)
 * with Logo left, Close/Back right, and theme toggle.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo to="/" showSubtitle />
        <div className="flex items-center gap-2.5">
          <ThemeToggle compact />
          <Link
            to="/"
            aria-label="Back to home"
            title="Back to home"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] transition-colors duration-150 hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.8, 0.05, 0.2, 0.95] }}
          className="w-full max-w-[520px]"
        >
          <Card className="p-6 sm:p-8">
            <div className="mb-6 space-y-1.5 text-center">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--sw-text-primary)]">
                {title}
              </h1>
              <p className="text-base text-[var(--sw-text-secondary)]">
                {subtitle}
              </p>
            </div>

            {!isConfigured && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-[var(--sw-radius-md)] border border-[var(--sw-border)] bg-[var(--sw-warning-soft)] p-3.5 text-xs text-[var(--sw-text-primary)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-warning)]"
                  aria-hidden="true"
                />
                <span>
                  Supabase environment variables are not configured. Copy{' '}
                  <code>.env.example</code> to <code>.env</code> and add your
                  project URL and anon key.
                </span>
              </div>
            )}

            {children}

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-[var(--sw-border)] pt-4 text-xs text-[var(--sw-text-muted)]">
              <ShieldCheck className="h-4 w-4 text-[var(--sw-income)]" aria-hidden="true" />
              <span>Secured by Supabase Auth &amp; PostgreSQL RLS</span>
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
