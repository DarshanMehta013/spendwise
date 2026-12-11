import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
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
 * Neo-Brutalist centered authentication shell for password recovery pages.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
        <Logo to="/" />
        <ThemeToggle compact />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[460px]"
        >
          <Card className="rounded-2xl border-[3px] border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-6 shadow-[var(--sw-brutal-shadow-lg)] sm:p-8">
            <div className="mb-6 flex justify-center">
              <Logo to="/" showSubtitle />
            </div>

            <div className="mb-6 space-y-1.5 text-center">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)]">
                {title}
              </h1>
              <p className="text-sm text-[var(--sw-text-secondary)]">
                {subtitle}
              </p>
            </div>

            {!isConfigured && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-warning-soft)] p-3.5 text-xs font-semibold text-[var(--sw-text-primary)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-warning)]"
                  strokeWidth={2}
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

            <div className="mt-6 flex items-center justify-center gap-2 border-t-2 border-[var(--sw-border)] pt-4 text-xs font-medium text-[var(--sw-text-muted)]">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[var(--sw-income)]"
                strokeWidth={2}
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
