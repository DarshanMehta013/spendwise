import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Layers,
  Lock,
  Palette,
  Route,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useTheme } from '@/hooks/useTheme';

const COLOR_TOKENS = [
  { name: 'Primary', cssVar: '--sw-primary', hasBorder: false },
  { name: 'Accent Indigo', cssVar: '--sw-accent', hasBorder: false },
  { name: 'Canvas', cssVar: '--sw-bg', hasBorder: true },
  { name: 'Surface', cssVar: '--sw-surface', hasBorder: true },
  { name: 'Surface Muted', cssVar: '--sw-surface-muted', hasBorder: true },
  { name: 'Primary Text', cssVar: '--sw-text-primary', hasBorder: false },
  { name: 'Income', cssVar: '--sw-income', hasBorder: false },
  { name: 'Warning', cssVar: '--sw-warning', hasBorder: false },
  { name: 'Expense', cssVar: '--sw-expense', hasBorder: false },
  { name: 'Info', cssVar: '--sw-info', hasBorder: false },
] as const;

const ROADMAP_PHASES = [
  { phase: 'Phase 0', title: 'Architecture & Foundation', status: 'Complete' },
  { phase: 'Phase 1', title: 'Supabase Schema, RLS & Auth', status: 'Complete' },
  { phase: 'Phase 2', title: 'Accounts & Categories', status: 'Complete' },
  { phase: 'Phase 3', title: 'Transactions Engine', status: 'Complete' },
  { phase: 'Phase 4', title: 'Budgets & Alerts', status: 'Complete' },
  { phase: 'Phase 5', title: 'Polar Design DNA & Analytics', status: 'Active' },
];

/**
 * Design system and architecture reference view using Polar Design DNA tokens
 * and synced with ThemeContext.
 */
export function FoundationPage() {
  const { resolvedTheme } = useTheme();
  const [resolvedHexes, setResolvedHexes] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const next: Record<string, string> = {};
    for (const token of COLOR_TOKENS) {
      const value = styles.getPropertyValue(token.cssVar).trim();
      next[token.cssVar] = value ? value.toUpperCase() : token.cssVar;
    }
    setResolvedHexes(next);
  }, [resolvedTheme]);

  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)] transition-colors duration-150">
      <header className="sticky top-0 z-10 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              to="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--sw-text-secondary)] transition-colors duration-150 hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Back to home</span>
              <span className="sm:hidden">Home</span>
            </Link>
            <Logo to="/" className="shrink-0 whitespace-nowrap" />
          </div>

          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Badge tone="primary" className="hidden sm:inline-flex">
              Polar Design DNA
            </Badge>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <section className="space-y-3">
          <Badge tone="income">Design System &amp; Architecture</Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            SpendWise Foundation
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--sw-text-secondary)]">
            Built on Polar-inspired high-contrast flat surfaces, Plus Jakarta Sans
            display typography, Inter tabular numerals, strict TypeScript, and
            PostgreSQL Row Level Security.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
              <Layers className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold">Modular Architecture</h2>
            <p className="mt-1.5 text-sm text-[var(--sw-text-secondary)]">
              Separated layers for UI primitives, feature modules, Zod schemas,
              Supabase services, hooks, and contexts.
            </p>
          </Card>

          <Card variant="muted">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-income-soft)] text-[var(--sw-income)]">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold">Security by Design</h2>
            <p className="mt-1.5 text-sm text-[var(--sw-text-secondary)]">
              PostgreSQL Row Level Security (RLS) per user, strict client-only
              anon keys, and zero hardcoded secrets.
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-info-soft)] text-[var(--sw-info)]">
              <Route className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold">Strict Type Safety</h2>
            <p className="mt-1.5 text-sm text-[var(--sw-text-secondary)]">
              TypeScript strict mode with path aliases, Zod runtime validation,
              and Recharts analytics pipelines.
            </p>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <Palette
                className="h-5 w-5 shrink-0 text-[var(--sw-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold">Design Tokens</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COLOR_TOKENS.map((token) => (
                <div
                  key={token.name}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--sw-border)] p-3"
                >
                  <span
                    className={`h-8 w-8 shrink-0 rounded-lg ${
                      token.hasBorder ? 'border border-[var(--sw-border-strong)]' : ''
                    }`}
                    style={{ backgroundColor: `var(${token.cssVar})` }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{token.name}</p>
                    <p className="sw-tabular font-mono text-xs text-[var(--sw-text-muted)]">
                      {resolvedHexes[token.cssVar] ?? token.cssVar}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="muted" className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <Lock
                className="h-5 w-5 shrink-0 text-[var(--sw-accent)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold">Implementation Roadmap</h2>
            </div>
            <ul className="space-y-2.5">
              {ROADMAP_PHASES.map((item) => (
                <li
                  key={item.phase}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        item.status === 'Complete'
                          ? 'text-[var(--sw-income)]'
                          : 'text-[var(--sw-accent)]'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="sw-tabular shrink-0 font-semibold">
                      {item.phase}
                    </span>
                    <span className="truncate text-[var(--sw-text-secondary)]">
                      {item.title}
                    </span>
                  </div>
                  <Badge
                    tone={item.status === 'Complete' ? 'income' : 'primary'}
                    className="shrink-0"
                  >
                    {item.status}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </main>
    </div>
  );
}
