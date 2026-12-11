import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Lock,
  PieChart,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Multi-Account Clarity',
    description:
      'Track checking, savings, credit, and cash balances in one unified ledger.',
    tone: 'bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]',
  },
  {
    icon: PieChart,
    title: 'Smart Category Budgets',
    description:
      'Set monthly or weekly limits per category and catch overspending early.',
    tone: 'bg-[var(--sw-info-soft)] text-[var(--sw-info)]',
  },
  {
    icon: BarChart3,
    title: 'Cashflow Intelligence',
    description:
      'Visualize income vs. expenses, savings rate, and spending velocity over time.',
    tone: 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]',
  },
  {
    icon: ShieldCheck,
    title: 'Row-Level Isolation',
    description:
      'Built on PostgreSQL Row Level Security so your financial data stays strictly yours.',
    tone: 'bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]',
  },
  {
    icon: CreditCard,
    title: 'Fast Transaction Logging',
    description:
      'Filter, search, categorize, and audit every transaction with zero friction.',
    tone: 'bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]',
  },
  {
    icon: TrendingUp,
    title: 'Actionable Net Worth',
    description:
      'See where every dollar goes and measure progress toward your savings goals.',
    tone: 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]',
  },
];

const BENEFITS = [
  'Zero spreadsheet maintenance — structured categories and instant totals',
  'Responsive across desktop, tablet, and mobile devices',
  'Light and dark themes tuned for long financial review sessions',
  'Strict validation and transparent audit trails on every entry',
];

const SAMPLE_KPIS = [
  {
    label: 'Total Balance',
    value: '$24,850.00',
    delta: '+4.2% this month',
    deltaClass: 'text-[var(--sw-income)]',
  },
  {
    label: 'Monthly Income',
    value: '$6,400.00',
    delta: '2 income sources',
    deltaClass: 'text-[var(--sw-text-secondary)]',
  },
  {
    label: 'Monthly Expenses',
    value: '$3,720.50',
    delta: '58.1% of income',
    deltaClass: 'text-[var(--sw-expense)]',
  },
  {
    label: 'Savings Rate',
    value: '41.9%',
    delta: 'Above 25% target',
    deltaClass: 'text-[var(--sw-income)]',
  },
];

const SAMPLE_BUDGETS = [
  { category: 'Groceries & Dining', spent: '$640', limit: '$850', pct: 75, tone: 'bg-[var(--sw-income)]' },
  { category: 'Housing & Utilities', spent: '$1,850', limit: '$1,900', pct: 97, tone: 'bg-[var(--sw-warning)]' },
  { category: 'Transport & Travel', spent: '$310', limit: '$500', pct: 62, tone: 'bg-[var(--sw-income)]' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      {/* Single-row non-wrapping header */}
      <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5">
          <Logo to="/" className="shrink-0 whitespace-nowrap" />

          <nav
            aria-label="Primary landing navigation"
            className="hidden items-center gap-6 whitespace-nowrap font-body text-sm font-semibold text-[var(--sw-text-secondary)] md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Features
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Preview
            </a>
            <a
              href="#benefits"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Benefits
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2.5">
            <ThemeToggle compact />
            <Link to="/login" className="shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="whitespace-nowrap px-3 sm:px-4"
              >
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="shrink-0">
              <Button
                variant="primary"
                size="sm"
                className="whitespace-nowrap px-3 sm:px-4"
              >
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Band (White Surface) */}
        <section className="border-b border-[var(--sw-border)] bg-[var(--sw-surface)]">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.8, 0.05, 0.2, 0.95] }}
              className="mx-auto max-w-3xl text-center"
            >
              <Badge tone="primary" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Personal Finance Intelligence</span>
              </Badge>

              <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.06] tracking-tight text-[var(--sw-text-primary)] sm:text-5xl">
                Master your cashflow with{' '}
                <span className="mt-1 inline-block rounded-xl bg-[#9fe870] px-3 py-0.5 text-[#163300]">
                  calm precision
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--sw-text-secondary)] sm:text-lg">
                SpendWise brings together your accounts, categorized transactions,
                monthly budgets, and cashflow analytics in one clean, secure
                workspace.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    <span>Start Free Workspace</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
                <a href="#preview" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    <span>See Workspace Preview</span>
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Illustrative Static Preview Band (Sage-Tinted) */}
        <section id="preview" className="bg-[var(--sw-surface-muted)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Card className="overflow-hidden p-6 sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <Badge tone="neutral" className="mb-2">
                    Illustrative Snapshot · Sample Figures
                  </Badge>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Designed for instant financial clarity
                  </h2>
                  <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
                    Every balance, budget pace, and savings rate aligned at a glance.
                  </p>
                </div>
                <Link to="/register" className="shrink-0">
                  <Button variant="outline" size="sm">
                    <span>Create Your Workspace</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SAMPLE_KPIS.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4"
                  >
                    <p className="text-xs font-semibold text-[var(--sw-text-secondary)]">
                      {kpi.label}
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[var(--sw-text-primary)]">
                      {kpi.value}
                    </p>
                    <p className={`mt-1 text-xs font-semibold tabular-nums ${kpi.deltaClass}`}>
                      {kpi.delta}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-bg)] p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                    Monthly Budget Pacing
                  </p>
                  <span className="text-xs font-semibold tabular-nums text-[var(--sw-text-muted)]">
                    Sample Month
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  {SAMPLE_BUDGETS.map((item) => (
                    <div key={item.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--sw-text-primary)]">
                          {item.category}
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--sw-text-secondary)]">
                          {item.spent} / {item.limit}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sw-surface-muted)]">
                        <div
                          className={`h-full rounded-full ${item.tone}`}
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Feature Cards Band (White Surface) */}
        <section id="features" className="border-y border-[var(--sw-border)] bg-[var(--sw-surface)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <Badge tone="primary" className="mb-3">
                Core Capabilities
              </Badge>
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Everything you need to run personal finances cleanly
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.title}
                    variant="muted"
                    className="p-6 transition-colors duration-150"
                  >
                    <div
                      className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${feature.tone}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-[var(--sw-text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--sw-text-secondary)]">
                      {feature.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits Band (Sage-Tinted) */}
        <section id="benefits" className="bg-[var(--sw-surface-muted)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-8 lg:grid-cols-2">
              <div className="space-y-4">
                <Badge tone="secondary">Why SpendWise</Badge>
                <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Built for speed, privacy, and everyday clarity
                </h2>
                <p className="text-base leading-relaxed text-[var(--sw-text-secondary)]">
                  Instead of bloated widgets or noisy ads, SpendWise gives you a
                  focused workspace where every chart and table answers a real
                  financial question.
                </p>
                <ul className="space-y-3 pt-2">
                  {BENEFITS.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-sm text-[var(--sw-text-primary)]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-income)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Card className="p-6 sm:p-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)]">
                    <Lock className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--sw-text-primary)]">
                      Privacy-First Architecture
                    </h3>
                    <p className="text-xs text-[var(--sw-text-muted)]">
                      PostgreSQL Row Level Security
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[var(--sw-text-secondary)]">
                  Every account, transaction, and budget row is scoped to your
                  authenticated user ID at the database layer—never relying solely
                  on client-side filtering.
                </p>
              </Card>
            </div>
          </div>
        </section>

        {/* Editorial CTA Band (White Surface wrapping Deep Forest Card) */}
        <section className="border-t border-[var(--sw-border)] bg-[var(--sw-surface)] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-3xl bg-[#163300] p-8 text-center text-white sm:p-12">
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
                Ready to take control of your spending?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-[#d5e3cb]">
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
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-[#9fe870]/45 text-white hover:bg-white/10 sm:w-auto"
                  >
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[var(--sw-border)] bg-[var(--sw-bg)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-[var(--sw-text-secondary)] sm:flex-row sm:px-6">
          <Logo to="/" />
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a
              href="#features"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Features
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Preview
            </a>
            <a
              href="#benefits"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Benefits
            </a>
            <Link
              to="/login"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="transition-colors hover:text-[var(--sw-text-primary)]"
            >
              Create Account
            </Link>
          </div>
          <p className="text-xs tabular-nums text-[var(--sw-text-muted)]">
            © {new Date().getFullYear()} SpendWise. Personal Finance Intelligence.
          </p>
        </div>
      </footer>
    </div>
  );
}
