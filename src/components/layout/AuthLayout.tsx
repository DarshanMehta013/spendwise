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
 * Shared centered authentication shell with theme toggle and return navigation.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo to="/" showSubtitle />
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle compact />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <Card className="p-6 sm:p-8">
            <div className="mb-6 space-y-1.5 text-center">
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-[0.875rem] text-[var(--sw-text-secondary)]">
                {subtitle}
              </p>
            </div>

            {!isConfigured && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--sw-warning)]/30 bg-[var(--sw-warning-soft)] p-3 text-xs text-[var(--sw-text-primary)]"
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

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-[var(--sw-border)] pt-4 text-xs text-[var(--sw-text-secondary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--sw-secondary-text)]" aria-hidden="true" />
              <span>Secured by Supabase Auth &amp; PostgreSQL RLS</span>
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
