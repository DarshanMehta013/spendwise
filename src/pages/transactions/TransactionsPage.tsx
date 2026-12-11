import { useCallback, useEffect, useState } from 'react';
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
  const [page, setPage] = useState(1);
  const [filters, setFilters] =
    useState<TransactionFiltersState>(INITIAL_FILTERS);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTransactions = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);

    const { data, error } = await listTransactions({
      userId: user.id,
      page,
      pageSize: PAGE_SIZE,
      filters,
    });

    if (error || !data) {
      setLoadError(error ?? 'Unable to load transactions.');
      setIsLoading(false);
      return;
    }

    setTransactions(data.items);
    setTotalCount(data.totalCount);
    setIsLoading(false);
  }, [user, page, filters]);

  useEffect(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  const handleFiltersChange = (next: TransactionFiltersState) => {
    setFilters(next);
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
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
      void fetchTransactions();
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
    if (page !== 1) {
      setPage(1);
    } else {
      setTransactions((prev) => [data, ...prev].slice(0, PAGE_SIZE));
      setTotalCount((prev) => prev + 1);
      void fetchTransactions();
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

    if (transactions.length === 1 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      setTransactions((prev) => prev.filter((item) => item.id !== removedId));
      setTotalCount((prev) => Math.max(0, prev - 1));
      void fetchTransactions();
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            Transactions
          </h1>
          <p className="text-sm text-[var(--sw-text-secondary)]">
            Search, filter, sort, and export your income and expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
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

          <Button type="button" onClick={openAddModal}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Add Transaction</span>
          </Button>
        </div>
      </div>

      <Card variant="muted" className="p-4 sm:p-5">
        <TransactionFilters
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleResetFilters}
        />
      </Card>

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
