import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  PieChart,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const PILLARS = [
  {
    icon: Wallet,
    title: 'Multi-Account Clarity',
    description:
      'Track checking, savings, credit, and cash balances in one unified ledger with instant net totals.',
    tone: 'bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]',
  },
  {
    icon: PieChart,
    title: 'Smart Category Budgets',
    description:
      'Set monthly limits per category, monitor daily pacing against the calendar, and catch overspending early.',
    tone: 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]',
  },
  {
    icon: ShieldCheck,
    title: 'Row-Level Isolation',
    description:
      'Built on PostgreSQL Row Level Security so every account, transaction, and budget stays strictly yours.',
    tone: 'bg-[var(--sw-info-soft)] text-[var(--sw-info)]',
  },
];

const SAMPLE_KPIS = [
  {
    label: 'Total Balance',
    value: '$24,850.00',
    delta: '↑ 4.2%',
    tone: 'income' as const,
  },
  {
    label: 'Monthly Income',
    value: '$6,400.00',
    delta: '2 sources',
    tone: 'neutral' as const,
  },
  {
    label: 'Monthly Expenses',
    value: '$3,720.50',
    delta: '58.1% of income',
    tone: 'expense' as const,
  },
  {
    label: 'Savings Rate',
    value: '41.9%',
    delta: '↑ Above 25% goal',
    tone: 'income' as const,
  },
];

const SAMPLE_CATEGORIES = [
  { name: 'Housing', pct: 48, color: 'var(--sw-chart-series-1)' },
  { name: 'Groceries', pct: 24, color: 'var(--sw-chart-series-2)' },
  { name: 'Transport', pct: 16, color: 'var(--sw-chart-series-3)' },
  { name: 'Other', pct: 12, color: 'var(--sw-chart-series-4)' },
];

const SAMPLE_BUDGETS = [
  {
    category: 'Groceries & Dining',
    spent: '$640',
    limit: '$850',
    pct: 75,
    status: 'On pace',
    statusTone: 'income' as const,
    barColor: 'bg-[var(--sw-income)]',
  },
  {
    category: 'Housing & Utilities',
    spent: '$1,850',
    limit: '$1,900',
    pct: 97,
    status: 'Warning',
    statusTone: 'warning' as const,
    barColor: 'bg-[var(--sw-warning)]',
  },
  {
    category: 'Transport & Travel',
    spent: '$310',
    limit: '$500',
    pct: 62,
    status: 'On pace',
    statusTone: 'income' as const,
    barColor: 'bg-[var(--sw-income)]',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      {/* Minimal Sticky Header (zero 375px overflow) */}
      <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <Logo to="/" className="shrink-0 whitespace-nowrap" />

          <nav
            aria-label="Primary landing navigation"
            className="hidden items-center gap-6 whitespace-nowrap text-sm font-medium text-[var(--sw-text-secondary)] md:flex"
          >
            <a
              href="#preview"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Preview
            </a>
            <a
              href="#features"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Features
            </a>
            {import.meta.env.DEV && (
              <Link
                to="/foundation"
                className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
              >
                Foundation
              </Link>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
            <ThemeToggle compact />
            <Link to="/login" className="shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="whitespace-nowrap px-2.5 text-xs sm:px-3.5 sm:text-sm"
              >
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="shrink-0">
              <Button
                variant="primary"
                size="sm"
                className="whitespace-nowrap px-3 text-xs sm:px-4 sm:text-sm"
              >
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Terse 2-Line Hero */}
        <section className="border-b border-[var(--sw-border)] bg-[var(--sw-bg)]">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="mx-auto max-w-3xl text-center"
            >
              <Badge tone="primary" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Personal Finance Intelligence</span>
              </Badge>

              <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--sw-text-primary)] sm:text-5xl">
                Master your cashflow{' '}
                <br className="hidden sm:inline" />
                with{' '}
                <span className="text-[var(--sw-accent)]">calm precision.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[var(--sw-text-secondary)] sm:text-lg">
                Accounts, categorized transactions, monthly budgets, and cashflow
                analytics—unified in one private workspace.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <span>Start Free Workspace</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
                <a href="#preview" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    <span>See Workspace Preview</span>
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Workspace Preview Band */}
        <section id="preview" className="border-b border-[var(--sw-border)] bg-[var(--sw-surface)] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Card className="overflow-hidden bg-[var(--sw-bg)] p-5 sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <Badge tone="neutral" className="mb-2">
                    Illustrative Snapshot · Sample Figures
                  </Badge>
                  <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    Designed for instant financial clarity
                  </h2>
                  <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
                    Every balance, cashflow trend, and budget pace aligned at a glance.
                  </p>
                </div>
                <Link to="/register" className="shrink-0">
                  <Button variant="outline" size="sm">
                    <span>Create Your Workspace</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
              </div>

              {/* 4 KPI Strip */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SAMPLE_KPIS.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4"
                  >
                    <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                      {kpi.label}
                    </p>
                    <p className="sw-tabular mt-1.5 font-display text-2xl font-bold text-[var(--sw-text-primary)]">
                      {kpi.value}
                    </p>
                    <div className="mt-2">
                      <Badge tone={kpi.tone} className="sw-tabular">
                        {kpi.delta}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cashflow Area Chart + Category Donut */}
              <div className="mt-5 grid gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:p-5 lg:col-span-2">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                        Cashflow Trend
                      </p>
                      <p className="text-xs text-[var(--sw-text-muted)]">
                        6-month income vs. expenses
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium text-[var(--sw-text-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--sw-chart-income)]" />
                        Income
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[var(--sw-chart-expense)]" />
                        Expenses
                      </span>
                    </div>
                  </div>

                  <div className="w-full overflow-hidden">
                    <svg
                      viewBox="0 0 560 170"
                      className="h-40 w-full"
                      role="img"
                      aria-label="Sample 6-month cashflow area chart showing income above expenses"
                    >
                      <defs>
                        <linearGradient id="swLandingIncomeFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--sw-chart-income)" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="var(--sw-chart-income)" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="swLandingExpenseFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--sw-chart-expense)" stopOpacity="0.14" />
                          <stop offset="100%" stopColor="var(--sw-chart-expense)" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal Hairline Grid */}
                      {[30, 70, 110, 145].map((y) => (
                        <line
                          key={y}
                          x1="8"
                          y1={y}
                          x2="552"
                          y2={y}
                          stroke="var(--sw-chart-grid)"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                      ))}

                      {/* Income Area & Line */}
                      <path
                        d="M 16 62 C 80 54, 140 48, 210 52 C 280 56, 340 36, 420 40 C 480 43, 515 28, 544 26 L 544 145 L 16 145 Z"
                        fill="url(#swLandingIncomeFill)"
                      />
                      <path
                        d="M 16 62 C 80 54, 140 48, 210 52 C 280 56, 340 36, 420 40 C 480 43, 515 28, 544 26"
                        fill="none"
                        stroke="var(--sw-chart-income)"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                      />

                      {/* Expense Area & Line */}
                      <path
                        d="M 16 106 C 80 98, 140 112, 210 100 C 280 90, 340 104, 420 96 C 480 90, 515 98, 544 92 L 544 145 L 16 145 Z"
                        fill="url(#swLandingExpenseFill)"
                      />
                      <path
                        d="M 16 106 C 80 98, 140 112, 210 100 C 280 90, 340 104, 420 96 C 480 90, 515 98, 544 92"
                        fill="none"
                        stroke="var(--sw-chart-expense)"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                      />

                      {/* Month Labels */}
                      {[
                        { label: 'Jul', x: 20 },
                        { label: 'Aug', x: 122 },
                        { label: 'Sep', x: 224 },
                        { label: 'Oct', x: 326 },
                        { label: 'Nov', x: 428 },
                        { label: 'Dec', x: 530 },
                      ].map((m) => (
                        <text
                          key={m.label}
                          x={m.x}
                          y="164"
                          fill="var(--sw-chart-axis)"
                          fontSize="11"
                          fontFamily="var(--font-body)"
                        >
                          {m.label}
                        </text>
                      ))}
                    </svg>
                  </div>
                </div>

                {/* Category Donut */}
                <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:p-5">
                  <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                    Category Split
                  </p>
                  <p className="text-xs text-[var(--sw-text-muted)]">
                    Share of monthly spend
                  </p>

                  <div className="my-4 flex items-center justify-center">
                    <svg
                      viewBox="0 0 120 120"
                      className="h-28 w-28"
                      role="img"
                      aria-label="Sample expense category donut chart"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--sw-border)"
                        strokeWidth="14"
                      />
                      {/* 48% Housing */}
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--sw-chart-series-1)"
                        strokeWidth="14"
                        strokeDasharray="132.7 276.46"
                        strokeDashoffset="0"
                        transform="rotate(-90 60 60)"
                      />
                      {/* 24% Groceries */}
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--sw-chart-series-2)"
                        strokeWidth="14"
                        strokeDasharray="66.35 276.46"
                        strokeDashoffset="-132.7"
                        transform="rotate(-90 60 60)"
                      />
                      {/* 16% Transport */}
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--sw-chart-series-3)"
                        strokeWidth="14"
                        strokeDasharray="44.23 276.46"
                        strokeDashoffset="-199.05"
                        transform="rotate(-90 60 60)"
                      />
                      {/* 12% Other */}
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="var(--sw-chart-series-4)"
                        strokeWidth="14"
                        strokeDasharray="33.18 276.46"
                        strokeDashoffset="-243.28"
                        transform="rotate(-90 60 60)"
                      />
                      <text
                        x="60"
                        y="58"
                        textAnchor="middle"
                        fill="var(--sw-text-primary)"
                        fontSize="13"
                        fontWeight="700"
                        fontFamily="var(--font-display)"
                      >
                        $3,721
                      </text>
                      <text
                        x="60"
                        y="72"
                        textAnchor="middle"
                        fill="var(--sw-text-muted)"
                        fontSize="9"
                        fontFamily="var(--font-body)"
                      >
                        Total Out
                      </text>
                    </svg>
                  </div>

                  <div className="space-y-1.5">
                    {SAMPLE_CATEGORIES.map((cat) => (
                      <div
                        key={cat.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="inline-flex items-center gap-2 text-[var(--sw-text-secondary)]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.name}
                        </span>
                        <span className="sw-tabular font-semibold text-[var(--sw-text-primary)]">
                          {cat.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Vertically Stacked Budget Pacing Bars */}
              <div className="mt-5 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                    Monthly Budget Pacing
                  </p>
                  <span className="sw-tabular text-xs font-medium text-[var(--sw-text-muted)]">
                    Dec · Day 18 of 31 (58% elapsed)
                  </span>
                </div>
                <div className="space-y-4">
                  {SAMPLE_BUDGETS.map((item) => (
                    <div key={item.category} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--sw-text-primary)]">
                            {item.category}
                          </span>
                          <Badge tone={item.statusTone}>{item.status}</Badge>
                        </div>
                        <span className="sw-tabular font-semibold text-[var(--sw-text-secondary)]">
                          {item.spent} / {item.limit} ({item.pct}%)
                        </span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
                        <div
                          className={`h-full rounded-full ${item.barColor}`}
                          style={{ width: `${item.pct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 w-0.5 bg-[var(--sw-text-primary)]/45"
                          style={{ left: '58%' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 3-Pillar Features Band */}
        <section id="features" className="border-b border-[var(--sw-border)] bg-[var(--sw-bg)] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <Badge tone="primary" className="mb-3">
                Core Capabilities
              </Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to run personal finances cleanly
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <Card key={pillar.title} className="p-6">
                    <div
                      className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${pillar.tone}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-[var(--sw-text-primary)]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--sw-text-secondary)]">
                      {pillar.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Clean CTA Band */}
        <section className="bg-[var(--sw-surface)] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Card className="bg-[var(--sw-bg)] p-8 text-center sm:p-12">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
                Ready to take control of your spending?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-[var(--sw-text-secondary)]">
                Create your private SpendWise workspace in seconds and start
                tracking every dollar with clarity.
              </p>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/login" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Sign In
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[var(--sw-border)] bg-[var(--sw-bg)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-[var(--sw-text-secondary)] sm:flex-row sm:px-6">
          <Logo to="/" />
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a
              href="#preview"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Preview
            </a>
            <a
              href="#features"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Features
            </a>
            {import.meta.env.DEV && (
              <Link
                to="/foundation"
                className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
              >
                Foundation
              </Link>
            )}
            <Link
              to="/login"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
            >
              Create Account
            </Link>
          </div>
          <p className="sw-tabular text-xs text-[var(--sw-text-muted)]">
            © {new Date().getFullYear()} SpendWise. Personal Finance Intelligence.
          </p>
        </div>
      </footer>
    </div>
  );
}
