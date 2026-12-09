import { z } from 'zod';

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense'], {
    required_error: 'Transaction type is required',
  }),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .refine((val) => {
      const num = Number(val);
      return Number.isFinite(num) && num > 0;
    }, 'Amount must be greater than zero')
    .refine((val) => {
      const num = Number(val);
      return num <= 9999999999.99;
    }, 'Amount exceeds maximum limit')
    .refine(
      (val) => /^\d+(\.\d{1,2})?$/.test(val),
      'Enter a valid amount with up to 2 decimal places',
    ),
  category: z.string().trim().min(1, 'Category is required'),
  transactionDate: z
    .string()
    .trim()
    .min(1, 'Date is required')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date (YYYY-MM-DD)'),
  note: z
    .string()
    .trim()
    .max(500, 'Note must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});

export type TransactionFormValues = z.infer<typeof transactionSchema>;
