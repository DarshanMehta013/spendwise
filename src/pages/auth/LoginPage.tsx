import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { loginSchema, type LoginFormValues } from '@/schemas/auth';

const loginFormSchema = loginSchema.extend({
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

export function LoginPage() {
  const { login, loginWithGoogle, resendVerificationEmail, isConfigured } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    setUnverifiedEmail(null);

    const { error } = await login(values.email, values.password);
    if (error) {
      setAuthError(error);
      if (error.toLowerCase().includes('email not confirmed')) {
        setUnverifiedEmail(values.email);
      }
      return;
    }

    toast.success('Signed in successfully.');
    const state = location.state as { from?: { pathname?: string } } | null;
    navigate(state?.from?.pathname || '/dashboard', { replace: true });
  };

  const handleGoogleClick = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    const { error } = await loginWithGoogle();
    if (error) {
      setAuthError(error);
      setGoogleLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    setResendingEmail(true);
    const { error } = await resendVerificationEmail(unverifiedEmail);
    setResendingEmail(false);

    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Verification email sent. Check your inbox.');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your SpendWise workspace"
    >
      <div className="space-y-5">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1"
        >
          <span
            role="tab"
            aria-selected="true"
            className="flex h-9 items-center justify-center rounded-full bg-[var(--sw-bg)] text-sm font-semibold text-[var(--sw-text-primary)]"
          >
            Sign In
          </span>
          <Link
            to="/register"
            role="tab"
            aria-selected="false"
            className="flex h-9 items-center justify-center rounded-full text-sm font-medium text-[var(--sw-text-secondary)] transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
          >
            Create Account
          </Link>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={!isConfigured || googleLoading || isSubmitting}
          onClick={handleGoogleClick}
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.19 7.21 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.03A11.96 11.96 0 0 0 0 12c0 1.93.46 3.76 1.03 5.18l4-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.81 1.03 6.82l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </Button>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[var(--sw-border)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sw-text-muted)]">
            OR
          </span>
          <span className="h-px flex-1 bg-[var(--sw-border)]" />
        </div>

        {authError && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3 text-xs text-[var(--sw-expense)]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
            {unverifiedEmail && (
              <button
                type="button"
                disabled={resendingEmail}
                onClick={handleResendVerification}
                className="font-semibold underline hover:opacity-80 cursor-pointer disabled:opacity-50"
              >
                {resendingEmail
                  ? 'Sending verification email...'
                  : 'Resend verification email'}
              </button>
            )}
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

          <div className="space-y-1.5">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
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
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[var(--sw-accent)] hover:text-[var(--sw-accent-hover)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={!isConfigured || isSubmitting || googleLoading}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--sw-text-secondary)]">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-[var(--sw-accent)] hover:text-[var(--sw-accent-hover)] hover:underline"
          >
            Create one
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
