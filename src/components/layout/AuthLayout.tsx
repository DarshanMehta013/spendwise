import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ShieldCheck } from 'lucide-react';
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
 * Polar-inspired centered authentication shell on a flat canvas
 * with a clean "Back to home" link, theme toggle, and hairline-bordered card.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--sw-text-secondary)] transition-colors duration-150 hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <ThemeToggle compact />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          className="w-full max-w-[480px]"
        >
          <Card className="rounded-2xl border-[var(--sw-border)] bg-[var(--sw-surface)] p-6 sm:p-8">
            <div className="mb-6 flex justify-center">
              <Logo to="/" showSubtitle />
            </div>

            <div className="mb-6 space-y-1.5 text-center">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--sw-text-primary)]">
                {title}
              </h1>
              <p className="text-sm text-[var(--sw-text-secondary)]">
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
                  strokeWidth={1.75}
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
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[var(--sw-income)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Secured by Supabase Auth &amp; PostgreSQL RLS</span>
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
