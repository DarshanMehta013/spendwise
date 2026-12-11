import {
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

const COLOR_TOKENS = [
  { name: 'Primary Lime', hex: '#9FE870', swatchClass: 'bg-[var(--sw-primary)]' },
  { name: 'Forest Ink', hex: '#163300', swatchClass: 'bg-[var(--sw-secondary)]' },
  {
    name: 'Canvas',
    hex: '#F7F9F5',
    swatchClass: 'bg-[var(--sw-bg)] border border-[var(--sw-border-strong)]',
  },
  {
    name: 'Surface',
    hex: '#FFFFFF',
    swatchClass: 'bg-[var(--sw-surface)] border border-[var(--sw-border-strong)]',
  },
  {
    name: 'Muted Sage',
    hex: '#ECEFEA',
    swatchClass: 'bg-[var(--sw-surface-muted)] border border-[var(--sw-border)]',
  },
  { name: 'Primary Text', hex: '#0E0F0C', swatchClass: 'bg-[var(--sw-text-primary)]' },
  { name: 'Income', hex: '#137333', swatchClass: 'bg-[var(--sw-income)]' },
  { name: 'Warning', hex: '#9A4D00', swatchClass: 'bg-[var(--sw-warning)]' },
  { name: 'Expense', hex: '#C82829', swatchClass: 'bg-[var(--sw-expense)]' },
  { name: 'Info', hex: '#1459B3', swatchClass: 'bg-[var(--sw-info)]' },
];

const ROADMAP_PHASES = [
  { phase: 'Phase 0', title: 'Architecture & Foundation', status: 'Complete' },
  { phase: 'Phase 1', title: 'Supabase Schema, RLS & Auth', status: 'Complete' },
  { phase: 'Phase 2', title: 'Accounts & Categories', status: 'Complete' },
  { phase: 'Phase 3', title: 'Transactions Engine', status: 'Complete' },
  { phase: 'Phase 4', title: 'Budgets & Alerts', status: 'Complete' },
  { phase: 'Phase 5', title: 'Wise Design DNA & Analytics', status: 'Active' },
];

/**
 * Design system and architecture reference view using Wise Design DNA tokens
 * and synced with ThemeContext.
 */
export function FoundationPage() {
  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)] transition-colors duration-150">
      <header className="sticky top-0 z-10 sw-glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Logo to="/" showSubtitle className="shrink-0 whitespace-nowrap" />

          <div className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
            <Badge tone="primary" className="hidden sm:inline-flex">
              Wise Design DNA
            </Badge>
            <ThemeToggle />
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
            Built on Wise-inspired high-contrast flat surfaces, Plus Jakarta Sans
            display typography, Inter tabular numerals, strict TypeScript, and
            PostgreSQL Row Level Security.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]">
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
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Palette
                className="h-5 w-5 text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold">Design Tokens</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
              {COLOR_TOKENS.map((token) => (
                <div
                  key={token.name}
                  className="flex items-center gap-3 rounded-xl border border-[var(--sw-border)] p-3"
                >
                  <span
                    className={`h-8 w-8 shrink-0 rounded-lg ${token.swatchClass}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{token.name}</p>
                    <p className="font-mono text-xs tabular-nums text-[var(--sw-text-muted)]">
                      {token.hex}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="muted">
            <div className="mb-4 flex items-center gap-2">
              <Lock
                className="h-5 w-5 text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold">Implementation Roadmap</h2>
            </div>
            <ul className="space-y-2.5">
              {ROADMAP_PHASES.map((item) => (
                <li
                  key={item.phase}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        item.status === 'Complete'
                          ? 'text-[var(--sw-income)]'
                          : 'text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]'
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="shrink-0 font-semibold tabular-nums">
                      {item.phase}
                    </span>
                    <span className="truncate text-[var(--sw-text-secondary)]">
                      {item.title}
                    </span>
                  </div>
                  <Badge tone={item.status === 'Complete' ? 'income' : 'primary'}>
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
