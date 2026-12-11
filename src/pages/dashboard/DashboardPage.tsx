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
import { notifyDataUpdated } from '@/utils/events';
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
      notifyDataUpdated();
      await refresh({ silent: true });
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
    notifyDataUpdated();
    await refresh({ silent: true });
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
    notifyDataUpdated();
    await refresh({ silent: true });
  };

  const savingsRateValue =
    metrics.savingsRate === null ? '0.0%' : `${metrics.savingsRate.toFixed(1)}%`;

  const savingsStatusLabel =
    metrics.savingsRate === null
      ? 'No income'
      : metrics.savingsRate >= 0
        ? 'On track'
        : 'Deficit';

  const cashflowTotal = metrics.monthlyIncome + metrics.monthlyExpenses;
  const incomeSharePct =
    cashflowTotal > 0 ? (metrics.monthlyIncome / cashflowTotal) * 100 : 50;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Header + Action Bar */}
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
          <div className="grid gap-5 lg:grid-cols-12">
            <Skeleton className="h-72 w-full lg:col-span-5" rounded="lg" />
            <Skeleton className="h-72 w-full lg:col-span-7" rounded="lg" />
          </div>
          <div className="grid gap-5 lg:grid-cols-12">
            <Skeleton className="h-80 w-full lg:col-span-7" rounded="lg" />
            <Skeleton className="h-80 w-full lg:col-span-5" rounded="lg" />
          </div>
        </div>
      ) : error ? (
        /* Error State */
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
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
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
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
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-4.5 text-sm font-bold tracking-tight text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)] transition-all duration-150 ease-[var(--sw-ease-polar)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-surface-muted)] hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <PiggyBank className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Set Budgets</span>
            </Link>
          </div>
        </Card>
      ) : (
        /* Asymmetric Neo-Brutalist Bento Dashboard */
        <div className="space-y-6">
          {/* Row 1: Deep Burgundy Balance Command Hero (5 cols) + 6-Month Trend Chart (7 cols) */}
          <section
            aria-label="Net balance and cashflow trend"
            className="grid gap-6 lg:grid-cols-12"
          >
            {/* Deep Burgundy Hero Command Card */}
            <div className="min-w-0 lg:col-span-5">
              <div className="flex h-full flex-col justify-between gap-5 rounded-xl border-2 border-[#151515] bg-[#873B50] p-5 text-[#F7F2E8] shadow-[4px_4px_0px_#151515] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#F7F2E8] text-[#151515]">
                      <Wallet className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#F7F2E8]/80">
                        Total Balance
                      </p>
                      <p className="text-xs font-medium text-[#F7F2E8]/90">
                        {metrics.currentMonthLabel}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#151515] bg-[#F7F2E8] px-2.5 py-1 text-xs font-bold sw-tabular text-[#151515] shadow-[2px_2px_0px_#151515]">
                    <span>{savingsRateValue}</span>
                    <span className="opacity-70">· {savingsStatusLabel}</span>
                  </span>
                </div>

                <div className="space-y-3">
                  <p className="font-display text-3xl font-extrabold tracking-tight sw-tabular text-[#F7F2E8] sm:text-4xl">
                    {formatCurrency(metrics.totalBalance)}
                  </p>

                  {/* Monthly In vs Out Ratio Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#F7F2E8]/85 sw-tabular">
                      <span>Monthly Cashflow Split</span>
                      <span>
                        {incomeSharePct.toFixed(0)}% in ·{' '}
                        {(100 - incomeSharePct).toFixed(0)}% out
                      </span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-lg border-2 border-[#151515] bg-[#151515]">
                      <div
                        className="h-full bg-[#F7F2E8] transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, incomeSharePct))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Hero Sub-Metrics (clean hairline split, no extra boxes) */}
                <div className="grid grid-cols-2 divide-x-2 divide-[#151515]/25 border-t-2 border-[#151515]/25 pt-4">
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#F7F2E8]/75">
                      <span>Income</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <p className="mt-1 truncate font-display text-lg font-extrabold sw-tabular text-[#F7F2E8] sm:text-xl">
                      +{formatCurrency(metrics.monthlyIncome)}
                    </p>
                  </div>

                  <div className="min-w-0 pl-4">
                    <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#F7F2E8]/75">
                      <span>Expenses</span>
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    </div>
                    <p className="mt-1 truncate font-display text-lg font-extrabold sw-tabular text-[#F7F2E8] sm:text-xl">
                      -{formatCurrency(metrics.monthlyExpenses)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 6-Month Trend Area Chart */}
            <div className="min-w-0 lg:col-span-7">
              <MonthlyTrendChart data={metrics.monthlyTrend} />
            </div>
          </section>

          {/* Row 2: Recent Transactions (7 cols) + Expense Breakdown (5 cols) */}
          <section
            aria-label="Recent activity and spending breakdown"
            className="grid gap-6 lg:grid-cols-12"
          >
            {preferences.showRecentTransactions && (
              <div className="min-w-0 lg:col-span-7">
                <RecentTransactionsCard
                  transactions={metrics.recentTransactions}
                  totalCount={transactions.length}
                  onEdit={openEditModal}
                  onDelete={(tx) => setDeletingTx(tx)}
                />
              </div>
            )}

            <div
              className={`min-w-0 ${
                preferences.showRecentTransactions
                  ? 'lg:col-span-5'
                  : 'lg:col-span-12'
              }`}
            >
              <ExpenseCategoryChart
                data={metrics.expenseBreakdown}
                monthLabel={metrics.currentMonthLabel}
              />
            </div>
          </section>

          {/* Row 4: Budget Pacing & Overview */}
          {preferences.showBudgetOverview && (
            <section aria-label="Monthly budget pacing">
              <BudgetOverviewCard
                budgetItems={budgetItems}
                budgetSummary={budgetSummary}
                monthLabel={metrics.currentMonthLabel}
              />
            </section>
          )}
        </div>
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
