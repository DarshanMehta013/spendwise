import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DeleteConfirmationDialog } from '@/components/transactions/DeleteConfirmationDialog';
import { TransactionFilters } from '@/components/transactions/TransactionFilters';
import { TransactionList } from '@/components/transactions/TransactionList';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import {
  createTransaction,
  deleteTransaction,
  listFilteredTransactionsForExport,
  listTransactions,
  updateTransaction,
} from '@/services/transactionService';
import type {
  Transaction,
  TransactionFiltersState,
  TransactionInput,
} from '@/types';
import { downloadTransactionsCsv } from '@/utils/csvExport';
import { DATA_UPDATED_EVENT, notifyDataUpdated } from '@/utils/events';
import { formatCurrency } from '@/utils/format';

const PAGE_SIZE = 10;

const INITIAL_FILTERS: TransactionFiltersState = {
  search: '',
  type: 'all',
  category: 'all',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  sortBy: 'newest',
};

export function TransactionsPage() {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [summary, setSummary] = useState({
    totalIn: 0,
    totalOut: 0,
    net: 0,
  });
  const [page, setPage] = useState(1);
  const [filters, setFilters] =
    useState<TransactionFiltersState>(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const effectiveFilters = useMemo<TransactionFiltersState>(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTransactions = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!user) return;
      const currentRequestId = ++requestIdRef.current;
      if (!options?.silent) {
        setIsLoading(true);
      }
      setLoadError(null);

      const [paginatedResult, summaryResult] = await Promise.all([
        listTransactions({
          userId: user.id,
          page,
          pageSize: PAGE_SIZE,
          filters: effectiveFilters,
        }),
        listFilteredTransactionsForExport(user.id, effectiveFilters),
      ]);

      if (currentRequestId !== requestIdRef.current) return;

      const { data, error } = paginatedResult;

      if (error || !data) {
        if (!options?.silent) {
          setLoadError(error ?? 'Unable to load transactions.');
        }
        setIsLoading(false);
        return;
      }

      if (summaryResult.error) {
        if (!options?.silent) {
          setLoadError(summaryResult.error);
        }
        setIsLoading(false);
        return;
      }

      const summaryItems = summaryResult.data ?? data.items;
      let totalIn = 0;
      let totalOut = 0;
      for (const item of summaryItems) {
        if (item.type === 'income') {
          totalIn += item.amount;
        } else {
          totalOut += item.amount;
        }
      }

      setTransactions(data.items);
      setTotalCount(data.totalCount);
      setSummary({
        totalIn,
        totalOut,
        net: totalIn - totalOut,
      });
      setIsLoading(false);
    },
    [user, page, effectiveFilters],
  );

  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleDataUpdated = () => {
      void fetchTransactions({ silent: true });
    };
    window.addEventListener(DATA_UPDATED_EVENT, handleDataUpdated);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handleDataUpdated);
    };
  }, [fetchTransactions]);

  const handleFiltersChange = (next: TransactionFiltersState) => {
    setFilters(next);
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setDebouncedSearch('');
    setPage(1);
  };

  const handleExportCsv = async () => {
    if (!user) return;
    if (totalCount === 0) {
      toast.info('No transactions match the current filters to export.');
      return;
    }

    setIsExporting(true);
    const { data, error } = await listFilteredTransactionsForExport(
      user.id,
      filters,
    );
    setIsExporting(false);

    if (error || !data) {
      toast.error(error ?? 'Failed to export transactions.');
      return;
    }

    if (data.length === 0) {
      toast.info('No transactions match the current filters to export.');
      return;
    }

    downloadTransactionsCsv(data, filters);
    toast.success(`Exported ${data.length} transactions to CSV.`);
  };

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
      const { data, error } = await updateTransaction(
        user.id,
        editingTx.id,
        values,
      );
      if (error || !data) {
        const message = error ?? 'Failed to update transaction.';
        setModalError(message);
        toast.error(message);
        return;
      }

      setTransactions((prev) =>
        prev.map((item) => (item.id === data.id ? data : item)),
      );
      setModalOpen(false);
      setEditingTx(null);
      toast.success('Transaction updated.');
      notifyDataUpdated();
      void fetchTransactions({ silent: true });
      return;
    }

    const { data, error } = await createTransaction(user.id, values);
    if (error || !data) {
      const message = error ?? 'Failed to add transaction.';
      setModalError(message);
      toast.error(message);
      return;
    }

    setModalOpen(false);
    toast.success('Transaction added.');
    notifyDataUpdated();
    if (page !== 1) {
      setPage(1);
    } else {
      setTransactions((prev) => [data, ...prev].slice(0, PAGE_SIZE));
      setTotalCount((prev) => prev + 1);
      void fetchTransactions({ silent: true });
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deletingTx) return;
    setIsDeleting(true);

    const { error } = await deleteTransaction(user.id, deletingTx.id);
    setIsDeleting(false);

    if (error) {
      toast.error(error);
      return;
    }

    const removedId = deletingTx.id;
    setDeletingTx(null);
    toast.success('Transaction deleted.');
    notifyDataUpdated();

    if (transactions.length === 1 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      setTransactions((prev) => prev.filter((item) => item.id !== removedId));
      setTotalCount((prev) => Math.max(0, prev - 1));
      void fetchTransactions({ silent: true });
    }
  };

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.startDate !== '' ||
    filters.endDate !== '' ||
    filters.minAmount !== '' ||
    filters.maxAmount !== '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-[var(--sw-text-secondary)]">
            Search, filter, sort, and export your income and expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isLoading || isExporting || totalCount === 0}
            onClick={() => void handleExportCsv()}
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </Button>

          <Button type="button" size="md" onClick={openAddModal}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Add Transaction</span>
          </Button>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <TransactionFilters
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleResetFilters}
        />
      </Card>

      {/* Dynamic Filtered Summary Strip */}
      <div
        aria-label="Filtered transaction summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="min-w-0 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-4 py-3.5 shadow-[var(--sw-brutal-shadow-sm)]">
          <p className="text-xs font-medium text-[var(--sw-text-muted)]">Count</p>
          {isLoading ? (
            <div className="mt-1.5 h-6 w-16 animate-pulse rounded-lg bg-[var(--sw-surface-muted)]" />
          ) : (
            <p className="mt-1 truncate font-display text-base font-bold tracking-tight text-[var(--sw-text-primary)] sw-tabular sm:text-lg">
              {totalCount}
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-4 py-3.5 shadow-[var(--sw-brutal-shadow-sm)]">
          <p className="text-xs font-medium text-[var(--sw-text-muted)]">Total In</p>
          {isLoading ? (
            <div className="mt-1.5 h-6 w-24 animate-pulse rounded-lg bg-[var(--sw-surface-muted)]" />
          ) : (
            <p className="mt-1 truncate font-display text-base font-bold tracking-tight text-[var(--sw-income)] sw-tabular sm:text-lg">
              +{formatCurrency(summary.totalIn)}
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-4 py-3.5 shadow-[var(--sw-brutal-shadow-sm)]">
          <p className="text-xs font-medium text-[var(--sw-text-muted)]">Total Out</p>
          {isLoading ? (
            <div className="mt-1.5 h-6 w-24 animate-pulse rounded-lg bg-[var(--sw-surface-muted)]" />
          ) : (
            <p className="mt-1 truncate font-display text-base font-bold tracking-tight text-[var(--sw-expense)] sw-tabular sm:text-lg">
              -{formatCurrency(summary.totalOut)}
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-4 py-3.5 shadow-[var(--sw-brutal-shadow-sm)]">
          <p className="text-xs font-medium text-[var(--sw-text-muted)]">Net</p>
          {isLoading ? (
            <div className="mt-1.5 h-6 w-24 animate-pulse rounded-lg bg-[var(--sw-surface-muted)]" />
          ) : (
            <p
              className={`mt-1 truncate font-display text-base font-bold tracking-tight sw-tabular sm:text-lg ${
                summary.net > 0
                  ? 'text-[var(--sw-income)]'
                  : summary.net < 0
                    ? 'text-[var(--sw-expense)]'
                    : 'text-[var(--sw-text-primary)]'
              }`}
            >
              {summary.net > 0
                ? `+${formatCurrency(summary.net)}`
                : summary.net < 0
                  ? `-${formatCurrency(Math.abs(summary.net))}`
                  : formatCurrency(0)}
            </p>
          )}
        </div>
      </div>

      <TransactionList
        transactions={transactions}
        totalCount={totalCount}
        page={page}
        pageSize={PAGE_SIZE}
        isLoading={isLoading}
        error={loadError}
        hasActiveFilters={hasActiveFilters}
        onPageChange={setPage}
        onEdit={openEditModal}
        onDelete={(tx) => setDeletingTx(tx)}
        onAdd={openAddModal}
        onResetFilters={handleResetFilters}
        onRetry={() => void fetchTransactions()}
      />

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
            ? `Are you sure you want to delete this ${deletingTx.type} (${deletingTx.category} · ${formatCurrency(deletingTx.amount)})? This action cannot be undone.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTx(null)}
      />
    </motion.div>
  );
}
