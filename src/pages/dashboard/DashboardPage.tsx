import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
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
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardData } from '@/hooks/useDashboardData';
import { usePreferences } from '@/hooks/usePreferences';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '@/services/transactionService';
import type { Transaction, TransactionInput } from '@/types';
import { formatCurrency } from '@/utils/format';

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
      {/* Header + Quick Add */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Financial Overview
          </h1>
          <p className="text-[0.875rem] text-[var(--sw-text-secondary)]">
            Live balances, cashflow, and spending for{' '}
            <span className="font-medium text-[var(--sw-text-primary)]">
              {metrics.currentMonthLabel}
            </span>
            .
          </p>
        </div>

        <Button type="button" onClick={openAddModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Quick Add Transaction</span>
        </Button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="space-y-6" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)]"
              />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="h-80 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)] lg:col-span-3" />
            <div className="h-80 animate-pulse rounded-[var(--sw-radius-lg)] bg-[var(--sw-surface-muted)] lg:col-span-2" />
          </div>
        </div>
      ) : error ? (
        /* Error State */
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-danger-soft)] text-[var(--sw-danger)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold">
            Unable to load financial dashboard
          </h2>
          <p className="mt-1.5 max-w-md text-[0.875rem] text-[var(--sw-text-secondary)]">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refresh()}
            className="mt-5"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </Card>
      ) : transactions.length === 0 ? (
        /* First-Time User Empty State */
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="sw-gradient-brand mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[#FCF1E9] shadow-md">
            <Wallet className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold">Welcome to your SpendWise Ledger</h2>
          <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-[var(--sw-text-secondary)]">
            You haven&apos;t recorded any transactions yet. Add your first
            income or expense entry to see your live balance, monthly savings
            rate, and spending breakdown.
          </p>
          <Button type="button" onClick={openAddModal} className="mt-6">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add First Transaction</span>
          </Button>
        </Card>
      ) : (
        /* Real Financial Dashboard */
        <>
          <section
            aria-label="Key financial metrics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Total Balance"
              value={formatCurrency(metrics.totalBalance)}
              subtitle={`All-time income (${formatCurrency(metrics.allTimeIncome)}) − expenses (${formatCurrency(metrics.allTimeExpenses)})`}
              icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-primary-soft)] text-[var(--sw-primary)]"
            />
            <StatCard
              label="Income This Month"
              value={formatCurrency(metrics.monthlyIncome)}
              subtitle={metrics.currentMonthLabel}
              icon={<ArrowUpRight className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-success-soft)] text-[var(--sw-success)]"
            />
            <StatCard
              label="Expenses This Month"
              value={formatCurrency(metrics.monthlyExpenses)}
              subtitle={metrics.currentMonthLabel}
              icon={<ArrowDownRight className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-danger-soft)] text-[var(--sw-danger)]"
            />
            <StatCard
              label="Savings Rate"
              value={savingsRateValue}
              subtitle={savingsRateSubtitle}
              icon={<PiggyBank className="h-5 w-5" aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-secondary-soft)] text-[var(--sw-secondary-text)]"
            />
          </section>

          <section
            aria-label="Financial charts"
            className="grid gap-6 lg:grid-cols-5"
          >
            <div className="lg:col-span-3">
              <MonthlyTrendChart data={metrics.monthlyTrend} />
            </div>
            <div className="lg:col-span-2">
              <ExpenseCategoryChart
                data={metrics.expenseBreakdown}
                monthLabel={metrics.currentMonthLabel}
              />
            </div>
          </section>

          {preferences.showBudgetOverview && (
            <BudgetOverviewCard
              budgetItems={budgetItems}
              budgetSummary={budgetSummary}
              monthLabel={metrics.currentMonthLabel}
            />
          )}

          {preferences.showRecentTransactions && (
            <RecentTransactionsCard
              transactions={metrics.recentTransactions}
              onEdit={openEditModal}
              onDelete={(tx) => setDeletingTx(tx)}
            />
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
