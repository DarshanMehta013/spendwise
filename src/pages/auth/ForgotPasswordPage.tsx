import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '@/schemas/auth';

export function ForgotPasswordPage() {
  const { resetPassword, isConfigured } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setAuthError(null);
    const { error } = await resetPassword(values.email);

    if (error) {
      setAuthError(error);
      return;
    }

    setSentEmail(values.email);
    toast.success('Password reset link sent.');
  };

  if (sentEmail) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="Password reset instructions sent"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-income-soft)] text-[var(--sw-income)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--sw-text-secondary)]">
            If an account exists for{' '}
            <span className="font-semibold text-[var(--sw-text-primary)]">
              {sentEmail}
            </span>
            , you will receive a password reset link shortly.
          </p>
          <Link to="/login" className="block pt-2">
            <Button variant="outline" size="lg" className="w-full">
              Back to Sign In
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter your email to receive a recovery link"
    >
      <div className="space-y-5">
        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3 text-xs text-[var(--sw-expense)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Button
            type="submit"
            size="lg"
            disabled={!isConfigured || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending link...</span>
              </>
            ) : (
              <span>Send Reset Link</span>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--sw-text-secondary)]">
          Remembered your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--sw-accent)] hover:text-[var(--sw-accent-hover)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
