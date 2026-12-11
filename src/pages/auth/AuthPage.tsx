import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/hooks/useAuth';
import {
  loginSchema,
  signupSchema,
  type LoginFormValues,
  type SignupFormValues,
} from '@/schemas/auth';

const loginFormSchema = loginSchema.extend({
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters'),
});

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

/**
 * Neo-Brutalist sliding-panel authentication page.
 * Keeps both Sign In and Create Account mounted on desktop so switching modes
 * triggers a smooth sliding overlay animation between halves.
 */
export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    login,
    signup,
    loginWithGoogle,
    resendVerificationEmail,
    isConfigured,
  } = useAuth();

  const isSignUp = location.pathname === '/register';

  const [loginShowPassword, setLoginShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  const [signupShowPassword, setSignupShowPassword] = useState(false);
  const [signupShowConfirm, setSignupShowConfirm] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(
    null,
  );

  const [googleLoading, setGoogleLoading] = useState(false);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    mode: 'onTouched',
  });

  const signupForm = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onTouched',
  });

  useEffect(() => {
    setLoginError(null);
    setSignupError(null);
  }, [isSignUp]);

  const watchedSignupPassword = signupForm.watch('password') ?? '';
  const hasMinLength = watchedSignupPassword.length >= 8;
  const hasUppercase = /[A-Z]/.test(watchedSignupPassword);
  const hasNumber = /[0-9]/.test(watchedSignupPassword);
  const strengthScore =
    (hasMinLength ? 1 : 0) + (hasUppercase ? 1 : 0) + (hasNumber ? 1 : 0);

  const switchMode = (target: 'login' | 'register') => {
    setVerificationEmail(null);
    navigate(target === 'register' ? '/register' : '/login');
  };

  const handleGoogleClick = async () => {
    setLoginError(null);
    setSignupError(null);
    setGoogleLoading(true);
    const { error } = await loginWithGoogle();
    if (error) {
      if (isSignUp) setSignupError(error);
      else setLoginError(error);
      setGoogleLoading(false);
    }
  };

  const onLoginSubmit = async (values: LoginFormValues) => {
    setLoginError(null);
    setUnverifiedEmail(null);

    const { error } = await login(values.email, values.password);
    if (error) {
      setLoginError(error);
      if (error.toLowerCase().includes('email not confirmed')) {
        setUnverifiedEmail(values.email);
      }
      return;
    }

    toast.success('Signed in successfully.');
    const state = location.state as { from?: { pathname?: string } } | null;
    navigate(state?.from?.pathname || '/dashboard', { replace: true });
  };

  const onSignupSubmit = async (values: SignupFormValues) => {
    setSignupError(null);

    const { error, needsEmailVerification } = await signup({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });

    if (error) {
      setSignupError(error);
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

  const signInContent = (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <h1 className="font-display text-xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-2xl">
          Sign In
        </h1>
        <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
          Enter your credentials to open your ledger
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-10 w-full"
        disabled={
          !isConfigured || googleLoading || loginForm.formState.isSubmitting
        }
        onClick={handleGoogleClick}
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <GoogleIcon />
        )}
        <span>Continue with Google</span>
      </Button>

      <div className="flex items-center gap-3">
        <span className="h-0.5 flex-1 bg-[var(--sw-border)]" />
        <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--sw-text-muted)]">
          OR
        </span>
        <span className="h-0.5 flex-1 bg-[var(--sw-border)]" />
      </div>

      {loginError && (
        <div
          role="alert"
          className="space-y-1.5 rounded-xl border-2 border-[var(--sw-expense)] bg-[var(--sw-expense-soft)] p-2.5 text-xs font-semibold text-[var(--sw-expense)]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loginError}</span>
          </div>
          {unverifiedEmail && (
            <button
              type="button"
              disabled={resendingEmail}
              onClick={handleResendVerification}
              className="cursor-pointer font-bold underline hover:opacity-80 disabled:opacity-50"
            >
              {resendingEmail
                ? 'Sending verification email...'
                : 'Resend verification email'}
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={loginForm.handleSubmit(onLoginSubmit)}
        noValidate
        className="space-y-3"
      >
        <Input
          label="Email"
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="h-10"
          leftIcon={<Mail className="h-4 w-4" />}
          error={loginForm.formState.errors.email?.message}
          {...loginForm.register('email')}
        />

        <div className="space-y-1">
          <Input
            label="Password"
            id="login-password"
            type={loginShowPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            className="h-10"
            leftIcon={<Lock className="h-4 w-4" />}
            error={loginForm.formState.errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setLoginShowPassword((prev) => !prev)}
                aria-label={loginShowPassword ? 'Hide password' : 'Show password'}
                className="cursor-pointer rounded-lg p-1 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]"
              >
                {loginShowPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...loginForm.register('password')}
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-bold text-[var(--sw-accent)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="md"
          disabled={
            !isConfigured || loginForm.formState.isSubmitting || googleLoading
          }
          className="h-10 w-full uppercase tracking-wider"
        >
          {loginForm.formState.isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </Button>
      </form>
    </div>
  );

  const signUpContent = verificationEmail ? (
    <div className="space-y-4 py-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-income-soft)] text-[var(--sw-income)] shadow-[var(--sw-brutal-shadow-sm)]">
        <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="font-display text-xl font-extrabold text-[var(--sw-text-primary)]">
        Verify your email
      </h2>
      <p className="text-sm leading-relaxed text-[var(--sw-text-secondary)]">
        We sent a verification link to{' '}
        <span className="font-bold text-[var(--sw-text-primary)]">
          {verificationEmail}
        </span>
        . Click the link in your inbox to activate your account.
      </p>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => switchMode('login')}
      >
        Back to Sign In
      </Button>
    </div>
  ) : (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <h1 className="font-display text-xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-2xl">
          Create Account
        </h1>
        <p className="text-xs font-medium text-[var(--sw-text-secondary)]">
          Set up your personal finance workspace
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-10 w-full"
        disabled={
          !isConfigured || googleLoading || signupForm.formState.isSubmitting
        }
        onClick={handleGoogleClick}
      >
        {googleLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <GoogleIcon />
        )}
        <span>Sign up with Google</span>
      </Button>

      <div className="flex items-center gap-3">
        <span className="h-0.5 flex-1 bg-[var(--sw-border)]" />
        <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--sw-text-muted)]">
          OR
        </span>
        <span className="h-0.5 flex-1 bg-[var(--sw-border)]" />
      </div>

      {signupError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border-2 border-[var(--sw-expense)] bg-[var(--sw-expense-soft)] p-2.5 text-xs font-semibold text-[var(--sw-expense)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{signupError}</span>
        </div>
      )}

      <form
        onSubmit={signupForm.handleSubmit(onSignupSubmit)}
        noValidate
        className="space-y-2.5"
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Input
            label="Full name"
            id="signup-fullname"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            className="h-10"
            leftIcon={<User className="h-4 w-4" />}
            error={signupForm.formState.errors.fullName?.message}
            {...signupForm.register('fullName')}
          />

          <Input
            label="Email"
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-10"
            leftIcon={<Mail className="h-4 w-4" />}
            error={signupForm.formState.errors.email?.message}
            {...signupForm.register('email')}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Input
            label="Password"
            id="signup-password"
            type={signupShowPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min. 8 chars"
            className="h-10"
            leftIcon={<Lock className="h-4 w-4" />}
            error={signupForm.formState.errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setSignupShowPassword((prev) => !prev)}
                aria-label={signupShowPassword ? 'Hide password' : 'Show password'}
                className="cursor-pointer rounded-lg p-1 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]"
              >
                {signupShowPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...signupForm.register('password')}
          />

          <Input
            label="Confirm"
            id="signup-confirm-password"
            type={signupShowConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter"
            className="h-10"
            leftIcon={<Lock className="h-4 w-4" />}
            error={signupForm.formState.errors.confirmPassword?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setSignupShowConfirm((prev) => !prev)}
                aria-label={
                  signupShowConfirm
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                className="cursor-pointer rounded-lg p-1 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)]"
              >
                {signupShowConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            {...signupForm.register('confirmPassword')}
          />
        </div>

        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((segment) => {
              const filled = strengthScore >= segment;
              const barColor =
                strengthScore === 3
                  ? 'bg-[var(--sw-income)]'
                  : strengthScore === 2
                    ? 'bg-[var(--sw-warning)]'
                    : 'bg-[var(--sw-expense)]';
              return (
                <div
                  key={segment}
                  className="h-1.5 overflow-hidden rounded-sm border border-[var(--sw-border-brutal)]/40 bg-[var(--sw-surface-muted)]"
                >
                  <div
                    className={`h-full transition-all duration-200 ${
                      filled ? `${barColor} w-full` : 'w-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { ok: hasMinLength, label: '8+ chars' },
              { ok: hasUppercase, label: 'Uppercase' },
              { ok: hasNumber, label: 'Number' },
            ].map((rule) => (
              <span
                key={rule.label}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  rule.ok
                    ? 'border-[var(--sw-border-brutal)] bg-[var(--sw-income-soft)] text-[var(--sw-income)]'
                    : 'border-[var(--sw-border)] bg-[var(--sw-surface-muted)] text-[var(--sw-text-muted)]'
                }`}
              >
                {rule.ok && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{rule.label}</span>
              </span>
            ))}
          </div>
        </div>

        <Button
          type="submit"
          size="md"
          disabled={
            !isConfigured || signupForm.formState.isSubmitting || googleLoading
          }
          className="h-10 w-full uppercase tracking-wider"
        >
          {signupForm.formState.isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Creating account...</span>
            </>
          ) : (
            <span>Create Account</span>
          )}
        </Button>
      </form>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)] md:h-dvh md:overflow-hidden">
      <header className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-4 px-4 py-2.5 sm:px-6 sm:py-3">
        <Logo to="/" />
        <ThemeToggle compact />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-2 sm:px-6 sm:py-4">
        {!isConfigured && (
          <div
            role="alert"
            className="mb-3 flex w-full max-w-[880px] items-start gap-2.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-warning-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sw-warning)]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>
              Supabase environment variables are not configured. Copy{' '}
              <code>.env.example</code> to <code>.env</code> and add your project
              URL and anon key.
            </span>
          </div>
        )}

        {/* DESKTOP: Neo-Brutalist Dual-Panel Sliding Auth Container */}
        <div className="relative hidden w-full max-w-[880px] overflow-hidden rounded-2xl border-[3px] border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] shadow-[var(--sw-brutal-shadow-lg)] md:grid md:min-h-[470px] md:grid-cols-2">
          {/* Left Half: Sign In Form */}
          <motion.div
            animate={{
              opacity: isSignUp ? 0 : 1,
              x: isSignUp ? -28 : 0,
            }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden={isSignUp}
            className={`flex flex-col justify-center p-6 lg:p-8 ${
              isSignUp ? 'pointer-events-none select-none' : ''
            }`}
          >
            {signInContent}
          </motion.div>

          {/* Right Half: Create Account Form */}
          <motion.div
            animate={{
              opacity: isSignUp ? 1 : 0,
              x: isSignUp ? 0 : 28,
            }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden={!isSignUp}
            className={`flex flex-col justify-center p-6 lg:p-8 ${
              !isSignUp ? 'pointer-events-none select-none' : ''
            }`}
          >
            {signUpContent}
          </motion.div>

          {/* Sliding Acid-Volt / Acid-Lime Neo-Brutalist Overlay Panel */}
          <motion.div
            initial={false}
            animate={{ x: isSignUp ? '0%' : '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className={`absolute inset-y-0 left-0 z-20 flex w-1/2 flex-col items-center justify-center bg-[var(--sw-primary)] p-8 text-center text-[var(--sw-primary-ink)] lg:p-10 ${
              isSignUp
                ? 'border-r-[3px] border-[var(--sw-border-brutal)]'
                : 'border-l-[3px] border-[var(--sw-border-brutal)]'
            }`}
          >
            <AnimatePresence mode="wait">
              {isSignUp ? (
                <motion.div
                  key="overlay-signin"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2 }}
                  className="max-w-xs space-y-5"
                >
                  <span className="inline-block rounded-md border-2 border-[#0b0b0b] bg-white px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#0b0b0b] shadow-[2px_2px_0px_#0b0b0b]">
                    Already a member?
                  </span>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0b0b0b]">
                    Welcome Back!
                  </h2>
                  <p className="text-sm font-semibold leading-relaxed text-[#0b0b0b]/80">
                    Sign in with your email &amp; password to jump straight into
                    your SpendWise dashboard.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#0b0b0b] bg-white px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-[#0b0b0b] shadow-[4px_4px_0px_#0b0b0b] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#0b0b0b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                    <span>Sign In</span>
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="overlay-signup"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2 }}
                  className="max-w-xs space-y-5"
                >
                  <span className="inline-block rounded-md border-2 border-[#0b0b0b] bg-white px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#0b0b0b] shadow-[2px_2px_0px_#0b0b0b]">
                    First time here?
                  </span>
                  <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0b0b0b]">
                    Start Fresh.
                  </h2>
                  <p className="text-sm font-semibold leading-relaxed text-[#0b0b0b]/80">
                    Create your SpendWise account to track expenses, pace
                    monthly budgets, and export ledgers.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#0b0b0b] bg-white px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-[#0b0b0b] shadow-[4px_4px_0px_#0b0b0b] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#0b0b0b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                  >
                    <span>Create Account</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* MOBILE: Stacked Neo-Brutalist Banner + Sliding Form */}
        <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border-[3px] border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] shadow-[var(--sw-brutal-shadow)] md:hidden">
          <div className="flex items-center justify-between gap-3 border-b-[3px] border-[var(--sw-border-brutal)] bg-[var(--sw-primary)] px-4 py-3.5 text-[#0b0b0b]">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-80">
                {isSignUp ? 'Already have an account?' : 'New to SpendWise?'}
              </p>
              <p className="font-display text-sm font-extrabold">
                {isSignUp ? 'Switch to Sign In' : 'Create your account'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchMode(isSignUp ? 'login' : 'register')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#0b0b0b] bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0b0b0b] shadow-[2px_2px_0px_#0b0b0b] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <span>{isSignUp ? 'Sign In' : 'Sign Up'}</span>
              {isSignUp ? (
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="p-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={isSignUp ? 'mobile-signup' : 'mobile-login'}
                initial={{ opacity: 0, x: isSignUp ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isSignUp ? -20 : 20 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                {isSignUp ? signUpContent : signInContent}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
