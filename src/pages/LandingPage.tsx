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
    tone: 'bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]',
  },
  {
    icon: PieChart,
    title: 'Smart Category Budgets',
    description:
      'Set monthly or weekly limits per category and catch overspending early.',
    tone: 'bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]',
  },
  {
    icon: BarChart3,
    title: 'Cashflow Intelligence',
    description:
      'Visualize income vs. expenses, savings rate, and spending velocity over time.',
    tone: 'bg-[var(--sw-success-soft)] text-[var(--sw-success)]',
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
    tone: 'bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]',
  },
  {
    icon: TrendingUp,
    title: 'Actionable Net Worth',
    description:
      'See where every dollar goes and measure progress toward your savings goals.',
    tone: 'bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]',
  },
];

const BENEFITS = [
  'Zero spreadsheet maintenance — structured categories and instant totals',
  'Responsive across desktop, tablet, and mobile devices',
  'Light and dark themes tuned for long financial review sessions',
  'Strict validation and transparent audit trails on every entry',
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Logo to="/" showSubtitle />

          <nav
            aria-label="Primary landing navigation"
            className="hidden items-center gap-6 font-body text-[0.875rem] font-medium text-[var(--sw-text-secondary)] md:flex"
          >
            <a
              href="#features"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Features
            </a>
            <a
              href="#preview"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Preview
            </a>
            <a
              href="#benefits"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Benefits
            </a>
            <Link
              to="/dashboard"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Dashboard UI
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="mx-auto max-w-3xl text-center"
          >
            <Badge tone="primary" className="mb-4">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Personal Finance Intelligence Platform</span>
            </Badge>

            <h1 className="font-heading text-4xl font-bold leading-snug sm:text-5xl lg:text-6xl">
              Master your cashflow with{' '}
              <span className="text-[var(--sw-primary)] underline decoration-[var(--sw-secondary)] decoration-4 underline-offset-8">
                calm precision
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl font-body text-base leading-relaxed text-[var(--sw-text-secondary)] sm:text-lg">
              SpendWise brings together your accounts, categorized transactions,
              monthly budgets, and cashflow analytics in one clean, secure
              workspace.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  <span>Start Free Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/dashboard" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  <span>Explore Dashboard UI</span>
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>

        {/* Product Introduction & Dashboard Preview */}
        <section id="preview" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Card className="overflow-hidden p-6 sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <Badge tone="secondary" className="mb-2">
                  Interactive UI Preview · Sample Data
                </Badge>
                <h2 className="font-heading text-2xl font-bold leading-snug">
                  Designed for instant financial clarity
                </h2>
                <p className="mt-1 font-body text-[0.875rem] text-[var(--sw-text-secondary)]">
                  Preview of the SpendWise workspace layout before live
                  PostgreSQL data is connected.
                </p>
              </div>
              <Link to="/dashboard">
                <Button variant="secondary" size="sm">
                  <span>Open Full Preview</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-4 font-body sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4">
                <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                  Total Balance (Sample)
                </p>
                <p className="mt-1.5 font-body text-2xl font-bold tabular-nums">
                  $24,850.00
                </p>
                <p className="mt-1 text-xs font-medium tabular-nums text-[var(--sw-success)]">
                  +4.2% this month
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4">
                <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                  Monthly Income (Sample)
                </p>
                <p className="mt-1.5 font-body text-2xl font-bold tabular-nums">
                  $6,400.00
                </p>
                <p className="mt-1 text-xs text-[var(--sw-text-secondary)]">
                  2 income sources
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4">
                <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                  Monthly Expenses (Sample)
                </p>
                <p className="mt-1.5 font-body text-2xl font-bold tabular-nums">
                  $3,720.50
                </p>
                <p className="mt-1 text-xs font-medium tabular-nums text-[var(--sw-danger)]">
                  58.1% of income
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-4">
                <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
                  Savings Rate (Sample)
                </p>
                <p className="mt-1.5 font-body text-2xl font-bold tabular-nums">
                  41.9%
                </p>
                <p className="mt-1 text-xs font-medium tabular-nums text-[var(--sw-secondary-text)]">
                  Above 25% target
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Feature Cards */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <Badge tone="primary" className="mb-3">
              Core Capabilities
            </Badge>
            <h2 className="font-heading text-3xl font-bold leading-snug">
              Everything you need to run personal finances like a pro
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="p-6 hover:-translate-y-0.5">
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${feature.tone}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-body text-base font-semibold">
                    {feature.title}
                  </h3>
                  <p className="mt-2 font-body text-[0.875rem] leading-relaxed text-[var(--sw-text-secondary)]">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Benefits Section */}
        <section id="benefits" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              <Badge tone="secondary">Why SpendWise</Badge>
              <h2 className="font-heading text-3xl font-bold leading-snug">
                Built for speed, privacy, and everyday clarity
              </h2>
              <p className="font-body text-base leading-relaxed text-[var(--sw-text-secondary)]">
                Instead of bloated widgets or noisy ads, SpendWise gives you a
                focused workspace where every chart and table answers a real
                financial question.
              </p>
              <ul className="space-y-3 pt-2 font-body">
                {BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-[0.875rem]">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-secondary-text)]"
                      aria-hidden="true"
                    />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Card variant="muted" className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-body font-semibold">
                    Privacy-First Architecture
                  </h3>
                  <p className="font-body text-xs text-[var(--sw-text-secondary)]">
                    PostgreSQL Row Level Security
                  </p>
                </div>
              </div>
              <p className="font-body text-[0.875rem] leading-relaxed text-[var(--sw-text-secondary)]">
                Every account, transaction, and budget row is scoped to your
                authenticated user ID at the database layer—never relying solely
                on client-side filtering.
              </p>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="sw-gradient-brand rounded-3xl p-8 text-center text-[#FCF1E9] shadow-lg sm:p-12">
            <h2 className="font-heading text-2xl font-bold leading-snug sm:text-3xl">
              Ready to take control of your spending?
            </h2>
            <p className="mx-auto mt-3 max-w-xl font-body text-base text-[#FCF1E9]/90">
              Explore the SpendWise dashboard UI or preview the authentication
              experience today.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register">
                <Button
                  size="lg"
                  className="bg-[#FCF1E9] text-[#B45C18] hover:bg-white font-semibold"
                >
                  Create Free Account
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#FCF1E9]/45 text-[#FCF1E9] hover:bg-[#FCF1E9]/15"
                >
                  Open Dashboard Preview
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--sw-border)] bg-[var(--sw-surface-muted)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 font-body text-[0.875rem] text-[var(--sw-text-secondary)] sm:flex-row sm:px-6">
          <Logo to="/" />
          <div className="flex flex-wrap items-center gap-6">
            <Link
              to="/dashboard"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/transactions"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Transactions
            </Link>
            <Link
              to="/budgets"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Budgets
            </Link>
            <Link
              to="/login"
              className="hover:text-[var(--sw-text-primary)] transition-colors"
            >
              Sign In
            </Link>
          </div>
          <p className="text-xs">
            © {new Date().getFullYear()} SpendWise. Phase 1 UI Foundation.
          </p>
        </div>
      </footer>
    </div>
  );
}
