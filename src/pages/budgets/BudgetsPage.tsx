import { useMemo, useState } from 'react';
import { addMonths, format, startOfMonth, subMonths } from 'date-fns';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { BudgetFormModal } from '@/components/budgets/BudgetFormModal';
import { DeleteConfirmationDialog } from '@/components/transactions/DeleteConfirmationDialog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { useBudgetsData } from '@/hooks/useBudgetsData';
import {
  createBudget,
  deleteBudget,
  updateBudget,
} from '@/services/budgetService';
import type { Budget } from '@/types';
import { formatCurrency } from '@/utils/format';

export function BudgetsPage() {
  const { user } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState<Date>(() =>
    startOfMonth(new Date()),
  );

  const monthFirstDay = format(selectedMonth, 'yyyy-MM-01');
  const monthLabel = format(selectedMonth, 'MMMM yyyy');

  const { budgets, items, summary, isLoading, error, refresh } =
    useBudgetsData(selectedMonth);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const usedCategories = useMemo(
    () => budgets.map((b) => b.category),
    [budgets],
  );

  const openCreateModal = () => {
    setEditingBudget(null);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setModalError(null);
    setModalOpen(true);
  };

  const handleSaveBudget = async (values: {
    category: string;
    monthlyLimit: number;
  }) => {
    if (!user) return;
    setModalError(null);

    if (editingBudget) {
      const { error: updateErr } = await updateBudget(
        user.id,
        editingBudget.id,
        values,
      );
      if (updateErr) {
        setModalError(updateErr);
        toast.error(updateErr);
        return;
      }
      setModalOpen(false);
      setEditingBudget(null);
      toast.success('Budget updated.');
      await refresh();
      return;
    }

    const { error: createErr } = await createBudget(user.id, {
      ...values,
      month: monthFirstDay,
    });
    if (createErr) {
      setModalError(createErr);
      toast.error(createErr);
      return;
    }

    setModalOpen(false);
    toast.success('Budget created.');
    await refresh();
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingBudget) return;
    setIsDeleting(true);

    const { error: deleteErr } = await deleteBudget(user.id, deletingBudget.id);
    setIsDeleting(false);

    if (deleteErr) {
      toast.error(deleteErr);
      return;
    }

    setDeletingBudget(null);
    toast.success('Budget deleted.');
    await refresh();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      className="space-y-6"
    >
      {/* Header & Month Navigation */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            Budgets
          </h1>
          <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
            Set monthly category spending limits and track daily pacing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex w-full items-center justify-between gap-1 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] p-1 sm:w-auto sm:justify-start">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              aria-label="Previous month"
              onClick={() => setSelectedMonth((prev) => subMonths(prev, 1))}
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </Button>
            <span className="min-w-32 px-2 text-center text-sm font-semibold sw-tabular text-[var(--sw-text-primary)] sm:min-w-36">
              {monthLabel}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              aria-label="Next month"
              onClick={() => setSelectedMonth((prev) => addMonths(prev, 1))}
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </div>

          <Button type="button" onClick={openCreateModal} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Create Budget</span>
          </Button>
        </div>
      </div>

      {/* Loading */}
      {isLoading ? (
        <div className="space-y-6" aria-busy="true">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} rounded="lg" className="h-32" />
            ))}
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} rounded="lg" className="h-56" />
            ))}
          </div>
        </div>
      ) : error ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]">
            <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
            Unable to load budgets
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
      ) : items.length === 0 ? (
        <Card variant="muted" className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]">
            <PiggyBank className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--sw-text-primary)]">
            No budgets set for {monthLabel}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--sw-text-secondary)]">
            Create your first monthly category limit to track spending progress,
            daily safe-spend pace, and threshold alerts.
          </p>
          <Button type="button" onClick={openCreateModal} className="mt-5">
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Create Budget</span>
          </Button>
        </Card>
      ) : (
        <>
          {/* Summary KPIs */}
          <section
            aria-label="Monthly budget summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <StatCard
              label="Total Allocated"
              value={formatCurrency(summary.totalAllocated)}
              subtitle={`${items.length} active ${items.length === 1 ? 'budget' : 'budgets'}`}
              icon={<Wallet className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-accent-soft)] text-[var(--sw-accent)]"
            />
            <StatCard
              label="Total Spent"
              value={formatCurrency(summary.totalSpent)}
              subtitle={`${summary.overallUsagePercentage.toFixed(1)}% of allocated`}
              icon={<PiggyBank className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass="bg-[var(--sw-surface-muted)] text-[var(--sw-text-primary)]"
            />
            <StatCard
              label="Remaining Budget"
              value={formatCurrency(summary.totalRemaining)}
              subtitle={
                summary.totalRemaining < 0
                  ? 'Over total budget'
                  : `Available for ${monthLabel}`
              }
              icon={<Wallet className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass={
                summary.totalRemaining < 0
                  ? 'bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]'
                  : 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]'
              }
            />
            <StatCard
              label="Budget Alerts"
              value={String(summary.warningCount + summary.exceededCount)}
              subtitle={`${summary.exceededCount} exceeded · ${summary.warningCount} warning`}
              icon={<AlertTriangle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
              iconBgClass={
                summary.exceededCount > 0
                  ? 'bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]'
                  : summary.warningCount > 0
                    ? 'bg-[var(--sw-warning-soft)] text-[var(--sw-warning)]'
                    : 'bg-[var(--sw-income-soft)] text-[var(--sw-income)]'
              }
            />
          </section>

          {/* Category Budget Cards */}
          <section
            aria-label="Category budgets"
            className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {items.map((item) => (
              <BudgetCard
                key={item.budget.id}
                item={item}
                onEdit={openEditModal}
                onDelete={(b) => setDeletingBudget(b)}
              />
            ))}
          </section>
        </>
      )}

      <BudgetFormModal
        open={modalOpen}
        monthLabel={monthLabel}
        initialBudget={editingBudget}
        usedCategories={usedCategories}
        submitError={modalError}
        onSubmit={handleSaveBudget}
        onClose={() => {
          setModalOpen(false);
          setEditingBudget(null);
          setModalError(null);
        }}
      />

      <DeleteConfirmationDialog
        open={Boolean(deletingBudget)}
        title="Delete Budget"
        isDeleting={isDeleting}
        description={
          deletingBudget
            ? `Are you sure you want to delete the ${deletingBudget.category} budget (${formatCurrency(deletingBudget.monthlyLimit)}) for ${monthLabel}?`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingBudget(null)}
      />
    </motion.div>
  );
}
