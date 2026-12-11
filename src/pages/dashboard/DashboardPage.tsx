import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  PiggyBank,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { ExpenseCategoryChart } from '@/components/charts/ExpenseCategoryChart';
import { MonthlyTrendChart } from '@/components/charts/MonthlyTrendChart';
import { BudgetOverviewCard } from '@/components/dashboard/BudgetOverviewCard';
import { RecentTransactionsCard } from '@/components/dashboard/RecentTransactionsCard';
import { DeleteConfirmationDialog } from '@/components/transactions/DeleteConfirmationDialog';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardData } from '@/hooks/useDashboardData';
import { usePreferences } from '@/hooks/usePreferences';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '@/services/transactionService';
import type {
  Transaction,
  TransactionFiltersState,
  TransactionInput,
} from '@/types';
import { downloadTransactionsCsv } from '@/utils/csvExport';
import { formatCurrency } from '@/utils/format';

const DEFAULT_EXPORT_FILTERS: TransactionFiltersState = {
  search: '',
  type: 'all',
  category: 'all',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  sortBy: 'newest',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const {
    transactions,
    metrics,
    budgetItems,
    budgetSummary,
    isLoading,
    error,
    refresh,
  } = useDashboardData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openAddModal = () => {
    setEditingTx(null);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalError(null);
    setModalOpen(true);
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      toast.info('No transactions available to export.');
      return;
    }
    downloadTransactionsCsv(transactions, DEFAULT_EXPORT_FILTERS);
    toast.success(`Exported ${transactions.length} transactions to CSV.`);
  };

  const handleSaveTransaction = async (values: TransactionInput) => {
    if (!user) return;
    setModalError(null);

    if (editingTx) {
      const { error: updateErr } = await updateTransaction(
        user.id,
        editingTx.id,
        values,
      );
      if (updateErr) {
        setModalError(updateErr);
        toast.error(updateErr);
        return;
      }
      setModalOpen(false);
      setEditingTx(null);
      toast.success('Transaction updated.');
      await refresh();
      return;
    }

    const { error: createErr } = await createTransaction(user.id, values);
    if (createErr) {
      setModalError(createErr);
      toast.error(createErr);
      return;
    }

    setModalOpen(false);
    toast.success('Transaction added.');
    await refresh();
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingTx) return;
    setIsDeleting(true);

    const { error: deleteErr } = await deleteTransaction(user.id, deletingTx.id);
    setIsDeleting(false);

    if (deleteErr) {
      toast.error(deleteErr);
      return;
    }

    setDeletingTx(null);
    toast.success('Transaction deleted.');
    await refresh();
  };

  const savingsRateValue =
    metrics.savingsRate === null ? '0.0%' : `${metrics.savingsRate.toFixed(1)}%`;

  const savingsRateSubtitle =
    metrics.savingsRate === null
      ? `No income recorded in ${metrics.currentMonthLabel}`
      : metrics.savingsRate >= 0
        ? `Saved of ${metrics.currentMonthLabel} income`
        : 'Expenses exceed monthly income';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Polar Header + Pill CTAs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            Financial Overview
          </h1>
          <p className="text-sm text-[var(--sw-text-secondary)]">
            Live balances, cashflow, and spending for{' '}
            <span className="font-semibold text-[var(--sw-text-primary)]">
              {metrics.currentMonthLabel}
            </span>
            .
          </p>
        </div>

        {!isLoading && !error && transactions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button type="button" onClick={openAddModal}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add Transaction</span>
            </Button>

            <Link
              to="/budgets"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--sw-border)] bg-transparent px-5 text-sm font-semibold text-[var(--sw-text-primary)] transition-colors duration-150 hover:border-[var(--sw-border-strong)] hover:bg-[var(--sw-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)]"
            >
              <PiggyBank className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Budgets</span>
            </Link>

            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
            >
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 w-full" rounded="lg" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-5">
            <Skeleton className="h-80 w-full lg:col-span-3" rounded="lg" />
            <Skeleton className="h-80 w-full lg:col-span-2" rounded="lg" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 w-full" rounded="lg" />
            <Skeleton className="h-72 w-full" rounded="lg" />
          </div>
        </div>
      ) : error ? (
        /* Error State */
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
            <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--sw-text-primary)]">
            Unable to load financial dashboard
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--sw-text-secondary)]">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refresh()}
            className="mt-5"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </Card>
      ) : transactions.length === 0 ? (
        /* First-Time User Empty State */
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
            <Wallet className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--sw-text-primary)]">
            Welcome to your SpendWise Ledger
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--sw-text-secondary)]">
            You haven&apos;t recorded any transactions yet. Add your first
            income or expense entry to see your live balance, monthly savings
            rate, and spending breakdown.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" onClick={openAddModal}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Add First Transaction</span>
            </Button>
            <Link
              to="/budgets"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--sw-border)] px-5 text-sm font-semibold text-[var(--sw-text-primary)] transition-colors hover:border-[var(--sw-border-strong)] hover:bg-[var(--sw-surface-muted)]"
            >
              <PiggyBank className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Set Budgets</span>
            </Link>
          </div>
        </Card>
      ) : (
        /* Real Financial Dashboard */
        <>
          {/* 4 Verdict-First KPIs */}
          <section
            aria-label="Key financial metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Total Balance"
              value={formatCurrency(metrics.totalBalance)}
              subtitle={`Net of ${formatCurrency(metrics.allTimeIncome)} in · ${formatCurrency(metrics.allTimeExpenses)} out`}
              icon={<Wallet className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-surface-muted)] text-[var(--sw-text-primary)]"
            />
            <StatCard
              label="Income This Month"
              value={formatCurrency(metrics.monthlyIncome)}
              subtitle={metrics.currentMonthLabel}
              icon={<ArrowUpRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-income-soft)] text-[var(--sw-income)]"
            />
            <StatCard
              label="Expenses This Month"
              value={formatCurrency(metrics.monthlyExpenses)}
              subtitle={metrics.currentMonthLabel}
              icon={<ArrowDownRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]"
            />
            <StatCard
              label="Savings Rate"
              value={savingsRateValue}
              delta={
                metrics.savingsRate !== null
                  ? metrics.savingsRate >= 0
                    ? 'On track'
                    : 'Deficit'
                  : undefined
              }
              deltaTone={
                metrics.savingsRate !== null
                  ? metrics.savingsRate >= 0
                    ? 'success'
                    : 'danger'
                  : 'neutral'
              }
              deltaLabel={savingsRateSubtitle}
              subtitle={savingsRateSubtitle}
              icon={<PiggyBank className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-info-soft)] text-[var(--sw-info)]"
            />
          </section>

          {/* 2-Column Chart Row */}
          <section
            aria-label="Financial charts"
            className="grid gap-6 lg:grid-cols-5"
          >
            <div className="min-w-0 lg:col-span-3">
              <MonthlyTrendChart data={metrics.monthlyTrend} />
            </div>
            <div className="min-w-0 lg:col-span-2">
              <ExpenseCategoryChart
                data={metrics.expenseBreakdown}
                monthLabel={metrics.currentMonthLabel}
              />
            </div>
          </section>

          {/* 2-Column Bottom Row */}
          {(preferences.showBudgetOverview || preferences.showRecentTransactions) && (
            <section
              aria-label="Budgets and recent activity"
              className="grid gap-6 lg:grid-cols-2"
            >
              {preferences.showBudgetOverview && (
                <div className={`min-w-0 ${!preferences.showRecentTransactions ? 'lg:col-span-2' : ''}`}>
                  <BudgetOverviewCard
                    budgetItems={budgetItems}
                    budgetSummary={budgetSummary}
                    monthLabel={metrics.currentMonthLabel}
                  />
                </div>
              )}

              {preferences.showRecentTransactions && (
                <div className={`min-w-0 ${!preferences.showBudgetOverview ? 'lg:col-span-2' : ''}`}>
                  <RecentTransactionsCard
                    transactions={metrics.recentTransactions}
                    onEdit={openEditModal}
                    onDelete={(tx) => setDeletingTx(tx)}
                  />
                </div>
              )}
            </section>
          )}
        </>
      )}

      <TransactionModal
        open={modalOpen}
        transaction={editingTx}
        submitError={modalError}
        onSubmit={handleSaveTransaction}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
          setModalError(null);
        }}
      />

      <DeleteConfirmationDialog
        open={Boolean(deletingTx)}
        isDeleting={isDeleting}
        description={
          deletingTx
            ? `Are you sure you want to delete this ${deletingTx.type} (${deletingTx.category} · ${formatCurrency(deletingTx.amount)})?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTx(null)}
      />
    </motion.div>
  );
}
