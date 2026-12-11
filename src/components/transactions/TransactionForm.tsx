import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { usePreferences } from '@/hooks/usePreferences';
import {
  transactionSchema,
  type TransactionFormValues,
} from '@/schemas/transaction';
import type { Transaction, TransactionInput, TransactionType } from '@/types';
import { getCategoriesForType } from '@/utils/categories';
import { SUPPORTED_CURRENCIES } from '@/utils/format';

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
  const { preferences } = usePreferences();
  const currencySymbol =
    SUPPORTED_CURRENCIES.find((c) => c.code === preferences.defaultCurrency)
      ?.symbol ?? '₹';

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
          className="flex items-start gap-2.5 rounded-[var(--sw-radius-md)] border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3 text-xs font-medium text-[var(--sw-expense)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Transaction Type Switcher */}
      <div className="space-y-1.5">
        <span className="block text-sm font-semibold text-[var(--sw-text-primary)]">
          Type
        </span>
        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-2 gap-1 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface-muted)] p-1"
        >
          {(['expense', 'income'] as const).map((typeOption) => {
            const active = selectedType === typeOption;
            return (
              <button
                key={typeOption}
                type="button"
                aria-pressed={active}
                onClick={() => handleTypeSelect(typeOption)}
                className={`h-9 rounded-lg text-sm font-bold capitalize transition-all duration-150 ease-[var(--sw-ease-polar)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] ${
                  active
                    ? typeOption === 'income'
                      ? 'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-income-soft)] text-[var(--sw-income)]'
                      : 'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-expense-soft)] text-[var(--sw-expense)]'
                    : 'border-2 border-transparent text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]'
                }`}
              >
                {typeOption}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Tabular Amount Input */}
      <Input
        label="Amount"
        type="number"
        step="0.01"
        min="0.01"
        inputMode="decimal"
        placeholder="0.00"
        className="h-12 text-lg font-semibold sw-tabular"
        leftIcon={
          <span className="text-base font-semibold text-[var(--sw-text-muted)]">
            {currencySymbol}
          </span>
        }
        error={errors.amount?.message}
        {...register('amount')}
      />

      {/* Category & Date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id="tx-category"
          label="Category"
          value={selectedCategory}
          onValueChange={(nextCat) =>
            setValue('category', nextCat, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
          error={errors.category?.message}
        >
          {availableCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </Select>

        <DatePicker
          id="tx-date"
          label="Date"
          value={watch('transactionDate')}
          onChange={(nextDate) =>
            setValue('transactionDate', nextDate, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
          error={errors.transactionDate?.message}
        />
      </div>

      {/* Note */}
      <div className="space-y-1.5">
        <label
          htmlFor="tx-note"
          className="block text-sm font-semibold text-[var(--sw-text-primary)]"
        >
          Note <span className="text-xs font-normal text-[var(--sw-text-muted)]">(optional)</span>
        </label>
        <textarea
          id="tx-note"
          rows={3}
          placeholder="e.g., Weekly groceries, Client invoice #104..."
          className="w-full rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-input-bg)] px-3.5 py-2.5 text-base font-medium text-[var(--sw-text-primary)] placeholder:text-[var(--sw-text-muted)] transition-all duration-150 ease-[var(--sw-ease-polar)] focus:shadow-[var(--sw-brutal-shadow-sm)] focus:outline-none"
          {...register('note')}
        />
        {errors.note && (
          <p role="alert" className="text-xs font-medium text-[var(--sw-expense)]">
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
