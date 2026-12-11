import { Modal } from '@/components/ui/Modal';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import type { Transaction, TransactionInput } from '@/types';

interface TransactionModalProps {
  open: boolean;
  transaction?: Transaction | null;
  submitError?: string | null;
  onSubmit: (values: TransactionInput) => Promise<void>;
  onClose: () => void;
}

/**
 * Modal wrapper for adding or editing a transaction.
 */
export function TransactionModal({
  open,
  transaction,
  submitError,
  onSubmit,
  onClose,
}: TransactionModalProps) {
  const isEditing = Boolean(transaction);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Transaction' : 'Add Transaction'}
      description={
        isEditing
          ? 'Update the details of your transaction.'
          : 'Record a new income or expense entry.'
      }
    >
      <TransactionForm
        key={`${open}-${transaction?.id ?? 'new'}`}
        initialTransaction={transaction}
        submitError={submitError}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  );
}
