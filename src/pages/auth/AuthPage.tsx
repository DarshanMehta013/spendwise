import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/hooks/useAuth';

function GoogleIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97ZM12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.19 7.21 24 12 24ZM5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.03A11.96 11.96 0 0 0 0 12c0 1.93.46 3.76 1.03 5.18l4-3.14ZM12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.81 1.03 6.82l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z" />
    </svg>
  );
}

/**
 * Neo-Brutalist Google-only authentication page with sliding Deep Burgundy curtain
 * between Sign In and Create Account views.
 */
export function AuthPage() {
  const location = useLocation();
  const { loginWithGoogle, isConfigured } = useAuth();

  const [isSignUp, setIsSignUp] = useState(location.pathname === '/register');
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    setIsSignUp(location.pathname === '/register');
  }, [location.pathname]);

  useEffect(() => {
    setAuthError(null);
  }, [isSignUp]);

  const switchMode = (target: 'login' | 'register') => {
    const nextIsSignUp = target === 'register';
    setIsSignUp(nextIsSignUp);
    window.history.replaceState(null, '', nextIsSignUp ? '/register' : '/login');
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    const { error } = await loginWithGoogle();
    if (error) {
      setAuthError(error);
      setGoogleLoading(false);
    }
  };

  const renderPanelContent = (mode: 'login' | 'register') => {
    const signupMode = mode === 'register';
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--sw-text-primary)] sm:text-3xl">
            {signupMode ? 'Create Account' : 'Sign In'}
          </h1>
          <p className="text-sm font-medium text-[var(--sw-text-secondary)]">
            {signupMode
              ? 'Get started with SpendWise using your Google account'
              : 'Continue with your Google account to open your ledger'}
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border-2 border-[var(--sw-expense)] bg-[var(--sw-expense-soft)] p-3 text-xs font-semibold text-[var(--sw-expense)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          size="lg"
          className="h-12 w-full uppercase tracking-wider"
          disabled={googleLoading}
          onClick={() => void handleGoogleAuth()}
        >
          {googleLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Connecting to Google...</span>
            </>
          ) : (
            <>
              <GoogleIcon />
              <span>
                {signupMode ? 'Sign up with Google' : 'Continue with Google'}
              </span>
            </>
          )}
        </Button>

        <div className="flex items-center gap-2 border-t-2 border-[var(--sw-border)] pt-4 text-xs font-medium text-[var(--sw-text-muted)]">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[var(--sw-text-primary)]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>Secured by Google OAuth, Supabase Auth &amp; PostgreSQL RLS</span>
        </div>
      </div>
    );
  };

  const signInContent = renderPanelContent('login');
  const signUpContent = renderPanelContent('register');

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--sw-bg)] text-[var(--sw-text-primary)] md:h-dvh md:overflow-hidden">
      <header className="mx-auto flex w-full max-w-[1060px] shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo to="/" />
      </header>

      <main className="mx-auto flex w-full max-w-[1060px] flex-1 flex-col items-center justify-center px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
        {!isConfigured && (
          <div
            role="alert"
            className="mb-3 flex w-full items-start gap-2.5 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-warning-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--sw-text-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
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

        {/* DESKTOP: Neo-Brutalist 3D-Kick + Elastic Burgundy Curtain Auth Container */}
        <div
          className="hidden w-full md:block"
          style={{ perspective: 1400 }}
        >
          <motion.div
            key={isSignUp ? 'deck-signup' : 'deck-login'}
            initial={{ rotateY: isSignUp ? -3.5 : 3.5, scale: 0.985 }}
            animate={{ rotateY: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="relative grid min-h-[460px] w-full grid-cols-2 overflow-hidden rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] shadow-[var(--sw-brutal-shadow)]"
          >
            {/* Left Half: Sign In */}
            <motion.div
              animate={{
                opacity: isSignUp ? 0 : 1,
                x: isSignUp ? -36 : 0,
                scale: isSignUp ? 0.96 : 1,
              }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden={isSignUp}
              className={`flex flex-col justify-center p-8 lg:px-12 lg:py-10 ${
                isSignUp ? 'pointer-events-none select-none' : ''
              }`}
            >
              {signInContent}
            </motion.div>

            {/* Right Half: Create Account */}
            <motion.div
              animate={{
                opacity: isSignUp ? 1 : 0,
                x: isSignUp ? 0 : 36,
                scale: isSignUp ? 1 : 0.96,
              }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden={!isSignUp}
              className={`flex flex-col justify-center p-8 lg:px-12 lg:py-10 ${
                !isSignUp ? 'pointer-events-none select-none' : ''
              }`}
            >
              {signUpContent}
            </motion.div>

            {/* Sliding Deep Burgundy (#873B50) Neo-Brutalist Curtain Panel */}
            <motion.div
              initial={false}
              animate={{
                x: isSignUp ? '0%' : '100%',
              }}
              transition={{
                type: 'spring',
                stiffness: 230,
                damping: 23,
                mass: 0.95,
              }}
              className={`absolute inset-y-0 left-0 z-20 flex w-1/2 flex-col items-center justify-center overflow-hidden bg-[#873B50] p-10 text-center text-[#F7F2E8] lg:p-12 ${
                isSignUp
                  ? 'border-r-2 border-[#151515]'
                  : 'border-l-2 border-[#151515]'
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-xl border border-[#F7F2E8]/20"
              />

              <AnimatePresence mode="wait">
                {isSignUp ? (
                  <motion.div
                    key="overlay-signin"
                    initial={{ opacity: 0, y: 18, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -18, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="relative z-10 max-w-xs space-y-5"
                  >
                    <span className="inline-block rounded-lg border-2 border-[#151515] bg-[#F7F2E8] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#151515] shadow-[2px_2px_0px_#151515]">
                      Already a member?
                    </span>
                    <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#F7F2E8]">
                      Welcome Back!
                    </h2>
                    <p className="text-sm font-medium leading-relaxed text-[#F7F2E8]/90">
                      Sign in with Google to jump straight into your SpendWise
                      dashboard.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#151515] bg-[#F7F2E8] px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-[#151515] shadow-[4px_4px_0px_#151515] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-white hover:shadow-[6px_6px_0px_#151515] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      <span>Sign In</span>
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="overlay-signup"
                    initial={{ opacity: 0, y: 18, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -18, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="relative z-10 max-w-xs space-y-5"
                  >
                    <span className="inline-block rounded-lg border-2 border-[#151515] bg-[#F7F2E8] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#151515] shadow-[2px_2px_0px_#151515]">
                      First time here?
                    </span>
                    <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#F7F2E8]">
                      Start Fresh.
                    </h2>
                    <p className="text-sm font-medium leading-relaxed text-[#F7F2E8]/90">
                      Create your SpendWise account with Google to track
                      expenses, pace monthly budgets, and export ledgers.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#151515] bg-[#F7F2E8] px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-[#151515] shadow-[4px_4px_0px_#151515] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-white hover:shadow-[6px_6px_0px_#151515] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                    >
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </div>

        {/* MOBILE: Stacked Neo-Brutalist Deep Burgundy Banner + 3D Card Switch */}
        <div className="w-full max-w-[440px] overflow-hidden rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] shadow-[var(--sw-brutal-shadow)] md:hidden">
          <div className="flex items-center justify-between gap-3 border-b-2 border-[#151515] bg-[#873B50] px-4 py-3.5 text-[#F7F2E8]">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-85">
                {isSignUp ? 'Already have an account?' : 'New to SpendWise?'}
              </p>
              <p className="font-display text-sm font-extrabold">
                {isSignUp ? 'Switch to Sign In' : 'Create your account'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchMode(isSignUp ? 'login' : 'register')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#151515] bg-[#F7F2E8] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#151515] shadow-[2px_2px_0px_#151515] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <span>{isSignUp ? 'Sign In' : 'Sign Up'}</span>
              {isSignUp ? (
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="p-5" style={{ perspective: 900 }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={isSignUp ? 'mobile-signup' : 'mobile-login'}
                initial={{ opacity: 0, rotateY: isSignUp ? 12 : -12, x: isSignUp ? 24 : -24 }}
                animate={{ opacity: 1, rotateY: 0, x: 0 }}
                exit={{ opacity: 0, rotateY: isSignUp ? -12 : 12, x: isSignUp ? -24 : 24 }}
                transition={{ type: 'spring', stiffness: 300, damping: 26 }}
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
