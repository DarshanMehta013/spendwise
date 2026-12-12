import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '@/schemas/auth';

export function ResetPasswordPage() {
  const { session, isLoading, updatePassword, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
  });

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!session) {
    return (
      <AuthLayout
        title="Recovery link expired"
        subtitle="Request a new password reset email to continue"
      >
        <div className="space-y-4 text-center">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3.5 text-left text-xs text-[var(--sw-expense)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Your password recovery session is missing or has expired. Please
              request a new reset link.
            </span>
          </div>
          <Link to="/forgot-password" className="block">
            <Button size="lg" className="w-full">
              Request New Reset Link
            </Button>
          </Link>
          <p className="text-sm text-[var(--sw-text-secondary)]">
            <Link
              to="/login"
              className="font-semibold text-[var(--sw-accent)] hover:text-[var(--sw-accent-hover)] hover:underline"
            >
              Return to Sign In
            </Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setAuthError(null);
    const { error } = await updatePassword(values.password);
    if (error) {
      setAuthError(error);
      return;
    }

    toast.success('Password updated successfully.');
    navigate('/dashboard', { replace: true });
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your account"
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
            label="New password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min. 8 chars, 1 uppercase, 1 number"
            hint="Use at least 8 characters with 1 uppercase letter and 1 number."
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password?.message}
            className="tabular-nums"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1.5 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...register('password')}
          />

          <Input
            label="Confirm new password"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? 'Hide confirm password' : 'Show confirm password'
                }
                className="rounded-lg p-1.5 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...register('confirmPassword')}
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
                <span>Updating password...</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--sw-text-secondary)]">
          <Link
            to="/login"
            className="font-semibold text-[var(--sw-accent)] hover:text-[var(--sw-accent-hover)] hover:underline"
          >
            Return to Sign In
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
