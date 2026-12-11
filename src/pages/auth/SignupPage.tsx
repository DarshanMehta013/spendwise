import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { signupSchema, type SignupFormValues } from '@/schemas/auth';

export function SignupPage() {
  const { signup, loginWithGoogle, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(
    null,
  );
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: SignupFormValues) => {
    setAuthError(null);

    const { error, needsEmailVerification } = await signup({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });

    if (error) {
      setAuthError(error);
      return;
    }

    if (needsEmailVerification) {
      setVerificationEmail(values.email);
      toast.success('Account created! Please check your email to verify.');
      return;
    }

    toast.success('Account created! Welcome to SpendWise.');
    navigate('/dashboard', { replace: true });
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

  if (verificationEmail) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="One quick step to activate your account"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--sw-income-soft)] text-[var(--sw-income)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--sw-text-secondary)]">
            We sent a verification link to{' '}
            <span className="font-semibold text-[var(--sw-text-primary)]">
              {verificationEmail}
            </span>
            . Click the link in your inbox to complete signup.
          </p>
          <Link to="/login" className="block pt-2">
            <Button variant="outline" size="lg" className="w-full">
              Return to Sign In
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start managing your finances with clarity"
    >
      <div className="space-y-5">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-1"
        >
          <Link
            to="/login"
            role="tab"
            aria-selected="false"
            className="flex h-9 items-center justify-center rounded-full text-sm font-medium text-[var(--sw-text-secondary)] transition-colors duration-150 hover:text-[var(--sw-text-primary)]"
          >
            Sign In
          </Link>
          <span
            role="tab"
            aria-selected="true"
            className="flex h-9 items-center justify-center rounded-full bg-[var(--sw-bg)] text-sm font-semibold text-[var(--sw-text-primary)]"
          >
            Create Account
          </span>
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
          <span>Sign up with Google</span>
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
            className="flex items-start gap-2.5 rounded-xl border border-[var(--sw-expense)]/30 bg-[var(--sw-expense-soft)] p-3 text-xs text-[var(--sw-expense)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            leftIcon={<User className="h-4 w-4" />}
            error={errors.fullName?.message}
            {...register('fullName')}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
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
            label="Confirm password"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                className="rounded-lg p-1.5 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sw-focus-ring)] cursor-pointer"
              >
                {showConfirmPassword ? (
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
            disabled={!isConfigured || isSubmitting || googleLoading}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--sw-text-secondary)]">
          Already have an account?{' '}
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
