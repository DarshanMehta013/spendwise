import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { usePreferences } from '@/hooks/usePreferences';
import { budgetSchema, type BudgetFormValues } from '@/schemas/budget';
import type { Budget } from '@/types';
import { EXPENSE_CATEGORIES } from '@/utils/categories';
import { SUPPORTED_CURRENCIES } from '@/utils/format';

interface BudgetFormModalProps {
  open: boolean;
  monthLabel: string;
  initialBudget?: Budget | null;
  usedCategories: string[];
  submitError?: string | null;
  onSubmit: (values: { category: string; monthlyLimit: number }) => Promise<void>;
  onClose: () => void;
}

/**
 * Modal form for creating or editing a monthly category budget.
 */
export function BudgetFormModal({
  open,
  monthLabel,
  initialBudget,
  usedCategories,
  submitError,
  onSubmit,
  onClose,
}: BudgetFormModalProps) {
  const isEditing = Boolean(initialBudget);
  const { preferences } = usePreferences();
  const currencySymbol =
    SUPPORTED_CURRENCIES.find((c) => c.code === preferences.defaultCurrency)
      ?.symbol ?? '₹';

  const defaultCategory =
    initialBudget?.category ??
    EXPENSE_CATEGORIES.find((cat) => !usedCategories.includes(cat)) ??
    EXPENSE_CATEGORIES[0];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    mode: 'onTouched',
    defaultValues: {
      category: defaultCategory,
      monthlyLimit: initialBudget ? String(initialBudget.monthlyLimit) : '',
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      category:
        initialBudget?.category ??
        EXPENSE_CATEGORIES.find((cat) => !usedCategories.includes(cat)) ??
        EXPENSE_CATEGORIES[0],
      monthlyLimit: initialBudget ? String(initialBudget.monthlyLimit) : '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialBudget, reset]);

  const handleFormSubmit = async (values: BudgetFormValues) => {
    await onSubmit({
      category: values.category,
      monthlyLimit: Number(values.monthlyLimit),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Budget' : 'Create Budget'}
      description={`Set a spending limit for ${monthLabel}.`}
      maxWidthClass="max-w-md"
    >
      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="space-y-4"
      >
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3 text-xs font-medium text-[var(--sw-expense)]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="budget-category"
            className="block text-sm font-semibold text-[var(--sw-text-primary)]"
          >
            Expense Category
          </label>
          <select
            id="budget-category"
            aria-invalid={Boolean(errors.category)}
            className="h-11 w-full rounded-xl border border-[var(--sw-border)] bg-[var(--sw-input-bg)] px-3.5 text-base text-[var(--sw-text-primary)] transition-colors duration-150 ease-[var(--sw-ease-polar)] hover:border-[var(--sw-border-hover)] focus:border-[var(--sw-focus-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--sw-focus-ring)]/20"
            {...register('category')}
          >
            {EXPENSE_CATEGORIES.map((cat) => {
              const alreadyUsed =
                usedCategories.includes(cat) && initialBudget?.category !== cat;
              return (
                <option key={cat} value={cat} disabled={alreadyUsed}>
                  {alreadyUsed ? `${cat} (already budgeted)` : cat}
                </option>
              );
            })}
          </select>
          {errors.category && (
            <p role="alert" className="text-xs font-medium text-[var(--sw-expense)]">
              {errors.category.message}
            </p>
          )}
        </div>

        <Input
          label="Monthly Limit"
          type="number"
          step="0.01"
          min="0.01"
          inputMode="decimal"
          placeholder="500.00"
          leftIcon={
            <span className="text-sm font-semibold sw-tabular">
              {currencySymbol}
            </span>
          }
          error={errors.monthlyLimit?.message}
          {...register('monthlyLimit')}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isEditing ? 'Saving...' : 'Creating...'}</span>
              </>
            ) : (
              <span>{isEditing ? 'Save Changes' : 'Create Budget'}</span>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
