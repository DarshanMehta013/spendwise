import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Lock,
  Moon,
  Palette,
  Route,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { ThemeMode } from '@/types';

const COLOR_TOKENS = [
  { name: 'Primary', hex: '#E37E31', swatchClass: 'bg-[var(--sw-primary)]' },
  { name: 'Secondary', hex: '#B3EF8F', swatchClass: 'bg-[var(--sw-secondary)]' },
  { name: 'Accent', hex: '#65E85E', swatchClass: 'bg-[var(--sw-accent)]' },
  {
    name: 'Background',
    hex: '#FDF7F2',
    swatchClass: 'bg-[var(--sw-bg)] border border-[var(--sw-border-strong)]',
  },
  { name: 'Text', hex: '#160B03', swatchClass: 'bg-[var(--sw-text-primary)]' },
  { name: 'Success', hex: '#16A34A', swatchClass: 'bg-[var(--sw-success)]' },
  { name: 'Warning', hex: '#E0731F', swatchClass: 'bg-[var(--sw-warning)]' },
  { name: 'Danger', hex: '#DC2626', swatchClass: 'bg-[var(--sw-danger)]' },
];

const ROADMAP_PHASES = [
  { phase: 'Phase 0', title: 'Architecture & Foundation', status: 'Active' },
  { phase: 'Phase 1', title: 'Supabase Schema, RLS & Auth', status: 'Planned' },
  { phase: 'Phase 2', title: 'Accounts & Categories', status: 'Planned' },
  { phase: 'Phase 3', title: 'Transactions Engine', status: 'Planned' },
  { phase: 'Phase 4', title: 'Budgets & Alerts', status: 'Planned' },
  { phase: 'Phase 5', title: 'Dashboard & Analytics', status: 'Planned' },
  { phase: 'Phase 6', title: 'Settings & Polish', status: 'Planned' },
];

/**
 * Phase 0 Foundation view: previews the SpendWise design system and architecture
 * without mock financial data or unimplemented backend integrations.
 */
export function FoundationPage() {
  const [theme, setTheme] = useState<ThemeMode>('light');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)] transition-colors duration-200">
      <header className="sticky top-0 z-10 sw-glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="sw-gradient-brand flex h-10 w-10 items-center justify-center rounded-xl text-[#FCF1E9] font-bold shadow-md">
              S
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">SpendWise</span>
              <p className="text-xs text-[var(--sw-text-secondary)]">
                Personal Finance Intelligence Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge tone="primary">Phase 0 · Foundation</Badge>
            <Button
              variant="outline"
              size="sm"
              aria-label="Toggle color theme"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-4 w-4" />
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" />
                  <span>Light</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <section className="space-y-3">
          <Badge tone="secondary">Architecture & Design System Ready</Badge>
          <h1 className="text-3xl font-bold sm:text-4xl">
            Foundation Initialized
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--sw-text-secondary)]">
            This workspace contains the Phase 0 project scaffold, strict TypeScript
            configuration, Tailwind CSS design tokens, folder architecture, and
            technical documentation. Authentication, database integration, and
            financial modules will be built incrementally in subsequent phases.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Modular Architecture</h2>
            <p className="mt-1.5 text-[0.875rem] text-[var(--sw-text-secondary)]">
              Separated layers for UI primitives, feature modules, Zod schemas,
              Supabase services, hooks, and contexts.
            </p>
          </Card>

          <Card variant="muted">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Security by Design</h2>
            <p className="mt-1.5 text-[0.875rem] text-[var(--sw-text-secondary)]">
              PostgreSQL Row Level Security (RLS) per user, strict client-only anon
              keys, and zero hardcoded secrets.
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-success-soft)] text-[var(--sw-success)]">
              <Route className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold">Strict Type Safety</h2>
            <p className="mt-1.5 text-[0.875rem] text-[var(--sw-text-secondary)]">
              TypeScript strict mode with path aliases, Zod runtime validation, and
              Recharts-ready analytics structure.
            </p>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Palette className="h-5 w-5 text-[var(--sw-primary)]" />
              <h2 className="text-lg font-semibold">Design Tokens</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {COLOR_TOKENS.map((token) => (
                <div
                  key={token.name}
                  className="flex items-center gap-3 rounded-xl border border-[var(--sw-border)] p-3"
                >
                  <span
                    className={`h-8 w-8 shrink-0 rounded-lg ${token.swatchClass}`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{token.name}</p>
                    <p className="text-xs text-[var(--sw-text-secondary)]">
                      {token.hex}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="muted">
            <div className="mb-4 flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--sw-secondary-text)]" />
              <h2 className="text-lg font-semibold">Implementation Roadmap</h2>
            </div>
            <ul className="space-y-2.5">
              {ROADMAP_PHASES.map((item) => (
                <li
                  key={item.phase}
                  className="flex items-center justify-between rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-[0.875rem]"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 ${
                        item.status === 'Active'
                          ? 'text-[var(--sw-secondary-text)]'
                          : 'text-[var(--sw-text-secondary)] opacity-40'
                      }`}
                    />
                    <span className="font-medium">{item.phase}</span>
                    <span className="text-[var(--sw-text-secondary)]">
                      {item.title}
                    </span>
                  </div>
                  <Badge tone={item.status === 'Active' ? 'success' : 'neutral'}>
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
