import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { AlertCircle, Calendar, DollarSign, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  transactionSchema,
  type TransactionFormValues,
} from '@/schemas/transaction';
import type { Transaction, TransactionInput, TransactionType } from '@/types';
import { getCategoriesForType } from '@/utils/categories';

interface TransactionFormProps {
  initialTransaction?: Transaction | null;
  submitError?: string | null;
  onSubmit: (values: TransactionInput) => Promise<void>;
  onCancel: () => void;
}

/**
 * Reusable React Hook Form + Zod transaction form for creating and editing entries.
 */
export function TransactionForm({
  initialTransaction,
  submitError,
  onSubmit,
  onCancel,
}: TransactionFormProps) {
  const isEditing = Boolean(initialTransaction);
  const todayIso = format(new Date(), 'yyyy-MM-dd');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    mode: 'onTouched',
    defaultValues: {
      type: initialTransaction?.type ?? 'expense',
      amount: initialTransaction ? String(initialTransaction.amount) : '',
      category: initialTransaction?.category ?? 'Food',
      transactionDate: initialTransaction?.transactionDate ?? todayIso,
      note: initialTransaction?.note ?? '',
    },
  });

  useEffect(() => {
    reset({
      type: initialTransaction?.type ?? 'expense',
      amount: initialTransaction ? String(initialTransaction.amount) : '',
      category: initialTransaction?.category ?? 'Food',
      transactionDate: initialTransaction?.transactionDate ?? todayIso,
      note: initialTransaction?.note ?? '',
    });
  }, [initialTransaction, reset, todayIso]);

  const selectedType = watch('type');
  const selectedCategory = watch('category');
  const availableCategories = getCategoriesForType(selectedType);

  useEffect(() => {
    if (!availableCategories.includes(selectedCategory)) {
      setValue('category', availableCategories[0], { shouldValidate: true });
    }
  }, [availableCategories, selectedCategory, setValue]);

  const handleTypeSelect = (type: TransactionType) => {
    setValue('type', type, { shouldValidate: true });
  };

  const handleFormSubmit = async (values: TransactionFormValues) => {
    await onSubmit({
      type: values.type,
      amount: Number(values.amount),
      category: values.category,
      transactionDate: values.transactionDate,
      note: values.note?.trim() ? values.note.trim() : null,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      noValidate
      className="space-y-4"
    >
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-[var(--sw-danger-soft)] p-3 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Transaction Type Switcher */}
      <div className="space-y-1.5">
        <span className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]">
          Type
        </span>
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1">
          {(['expense', 'income'] as const).map((typeOption) => {
            const active = selectedType === typeOption;
            return (
              <button
                key={typeOption}
                type="button"
                onClick={() => handleTypeSelect(typeOption)}
                className={`h-9 rounded-lg text-[0.875rem] font-medium capitalize transition-all cursor-pointer ${
                  active
                    ? typeOption === 'income'
                      ? 'bg-[var(--sw-success)] text-white shadow-xs'
                      : 'bg-[var(--sw-primary)] text-[#FCF1E9] shadow-xs'
                    : 'text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
                }`}
              >
                {typeOption}
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount & Date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Amount"
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          placeholder="0.00"
          leftIcon={<DollarSign className="h-4 w-4" />}
          error={errors.amount?.message}
          {...register('amount')}
        />

        <Input
          label="Date"
          type="date"
          leftIcon={<Calendar className="h-4 w-4" />}
          error={errors.transactionDate?.message}
          {...register('transactionDate')}
        />
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <label
          htmlFor="tx-category"
          className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]"
        >
          Category
        </label>
        <select
          id="tx-category"
          aria-invalid={Boolean(errors.category)}
          className="h-11 w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 text-[0.875rem] text-[var(--sw-text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          {...register('category')}
        >
          {availableCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        {errors.category && (
          <p role="alert" className="text-xs font-medium text-danger">
            {errors.category.message}
          </p>
        )}
      </div>

      {/* Note */}
      <div className="space-y-1.5">
        <label
          htmlFor="tx-note"
          className="block text-[0.875rem] font-medium text-[var(--sw-text-primary)]"
        >
          Note <span className="text-xs text-[var(--sw-text-secondary)]">(optional)</span>
        </label>
        <textarea
          id="tx-note"
          rows={3}
          placeholder="e.g., Weekly groceries, Client invoice #104..."
          className="w-full rounded-xl border border-[var(--sw-border-strong)] bg-[var(--sw-surface)] px-3.5 py-2.5 text-[0.875rem] text-[var(--sw-text-primary)] placeholder:text-[var(--sw-text-secondary)]/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          {...register('note')}
        />
        {errors.note && (
          <p role="alert" className="text-xs font-medium text-danger">
            {errors.note.message}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{isEditing ? 'Saving...' : 'Adding...'}</span>
            </>
          ) : (
            <span>{isEditing ? 'Save Changes' : 'Add Transaction'}</span>
          )}
        </Button>
      </div>
    </form>
  );
}
