import { z } from 'zod';

export const budgetSchema = z.object({
  category: z.string().trim().min(1, 'Category is required'),
  monthlyLimit: z
    .string()
    .trim()
    .min(1, 'Monthly limit is required')
    .refine((val) => {
      const num = Number(val);
      return Number.isFinite(num) && num > 0;
    }, 'Monthly limit must be greater than zero')
    .refine((val) => {
      const num = Number(val);
      return num <= 9999999999.99;
    }, 'Monthly limit exceeds maximum allowed amount')
    .refine(
      (val) => /^\d+(\.\d{1,2})?$/.test(val),
      'Enter a valid limit with up to 2 decimal places',
    ),
});

export type BudgetFormValues = z.infer<typeof budgetSchema>;
