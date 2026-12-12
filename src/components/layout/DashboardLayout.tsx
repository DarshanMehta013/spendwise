import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGroup, motion } from 'framer-motion';
import {
  BarChart3,
  ChevronRight,
  CreditCard,
  Download,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Settings,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { OfflineStatusPill } from '@/components/pwa/OfflineStatusPill';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import {
  getPeriodicSyncStatus,
  registerPeriodicSync,
  runFallbackPeriodicRefreshIfStale,
} from '@/lib/pwa/periodicSync';
import { initSyncManager } from '@/lib/pwa/syncManager';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: CreditCard },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

/**
 * Responsive Polar-inspired application shell with 240px hairline-bordered desktop sidebar,
 * 5-tab mobile bottom navigation bar, outside-click/Escape closing popovers,
 * breadcrumbs, theme toggle, and authenticated profile menu.
 */
export function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();
  const { canInstall, triggerInstall } = useInstallPrompt();
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);

  const currentTitle = ROUTE_TITLES[location.pathname] ?? 'Workspace';
  const activeNavIndex = NAV_ITEMS.findIndex((item) =>
    location.pathname.startsWith(item.to),
  );
  const displayName =
    profile?.fullName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account';
  const displayEmail = profile?.email || user?.email || '';

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const userId = user?.id;
    const cleanupSync = initSyncManager(userId);
    let cancelled = false;

    void registerPeriodicSync().then((status) => {
      if (!cancelled && status !== 'registered') {
        void runFallbackPeriodicRefreshIfStale(userId);
      }
    });

    const handleVisibilityRefresh = () => {
      if (
        document.visibilityState === 'visible' &&
        getPeriodicSyncStatus() !== 'registered'
      ) {
        void runFallbackPeriodicRefreshIfStale(userId);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityRefresh);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
      cleanupSync();
    };
  }, [user?.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, []);

  const handleLogout = async () => {
    setSigningOut(true);
    const { error } = await logout();
    setSigningOut(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Signed out.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--sw-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--sw-primary-ink)]"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar (240px Neo-Brutalist bordered, pinned full viewport height) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:justify-between overflow-y-auto border-r-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-4">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <Logo to="/dashboard" showSubtitle />
          </div>

          <LayoutGroup id="desktop-nav">
            <nav aria-label="Workspace navigation" className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--sw-focus-ring)]',
                        isActive
                          ? 'font-bold text-[var(--sw-primary-ink)]'
                          : 'text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layout
                            layoutId="desktop-nav-jelly-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 360,
                              damping: 24,
                              mass: 0.75,
                            }}
                            className="absolute inset-0 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-primary)] shadow-[var(--sw-brutal-shadow-sm)]"
                          />
                        )}
                        <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="relative z-10 truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>

        <div className="mt-6 space-y-3 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] p-3.5 text-xs shadow-[var(--sw-brutal-shadow-sm)]">
          <div className="flex items-center gap-2.5">
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={displayName}
                loading="lazy"
                decoding="async"
                className="h-9 w-9 shrink-0 rounded-lg border-2 border-[#151515] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#151515] bg-[#873B50] font-display text-xs font-extrabold text-[#F7F2E8] shadow-[2px_2px_0px_#151515]">
                {displayName.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-[var(--sw-text-primary)]">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-[var(--sw-text-muted)]">
                {displayEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#151515] bg-[var(--sw-surface)] px-3 py-2 font-bold text-[var(--sw-expense)] shadow-[2px_2px_0px_#151515] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-expense-soft)] hover:shadow-[3px_3px_0px_#151515] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="shrink-0 lg:hidden">
                <Logo to="/dashboard" />
              </div>

              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm lg:flex">
                <Link
                  to="/dashboard"
                  className="text-[var(--sw-text-muted)] transition-colors hover:text-[var(--sw-text-primary)]"
                >
                  SpendWise
                </Link>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sw-text-muted)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-[var(--sw-text-primary)]">
                  {currentTitle}
                </span>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              {canInstall && (
                <button
                  type="button"
                  onClick={() => {
                    void triggerInstall().then((res) => {
                      if (res === 'ios') setIosModalOpen(true);
                    });
                  }}
                  aria-label="Install SpendWise app"
                  title="Install SpendWise app"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[var(--sw-radius-sm,8px)] border-2 border-[var(--sw-border-strong,#0A0A0A)] bg-[var(--sw-surface,#FFFFFF)] px-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[var(--sw-text-primary,#0A0A0A)] shadow-[var(--sw-shadow-card,4px_4px_0_#0A0A0A)] transition-[transform,box-shadow] duration-120 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#0A0A0A] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sw-border-strong,#0A0A0A)] sm:px-3"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">INSTALL APP</span>
                </button>
              )}
              <OfflineStatusPill />

              {/* User Profile Menu */}
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-label="User profile menu"
                  aria-expanded={profileMenuOpen}
                  className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] px-2.5 text-sm shadow-[var(--sw-brutal-shadow-sm)] transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--sw-surface-muted)] hover:shadow-[var(--sw-brutal-shadow)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:h-9"
                >
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={displayName}
                      loading="lazy"
                      decoding="async"
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--sw-primary)] text-xs font-bold text-[var(--sw-primary-ink)]">
                      <User className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                  )}
                  <span className="hidden max-w-32 truncate text-xs font-semibold text-[var(--sw-text-primary)] sm:inline">
                    {displayName}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-2 shadow-[var(--sw-shadow-popover)]"
                  >
                    <div className="border-b border-[var(--sw-border)] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[var(--sw-text-primary)]">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-[var(--sw-text-muted)]">
                        {displayEmail}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
                      >
                        <Settings className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>Settings</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-expense)] transition-colors hover:bg-[var(--sw-expense-soft)] disabled:opacity-50"
                      >
                        <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 pb-28 outline-none sm:p-6 sm:pb-28 lg:p-8 lg:pb-8"
        >
          <div className="mx-auto max-w-7xl">
            <Suspense
              fallback={
                <div className="space-y-4 py-8" aria-busy="true">
                  <div className="h-8 w-48 animate-pulse rounded-xl bg-[var(--sw-surface-muted)]" />
                  <div className="h-64 w-full animate-pulse rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)]" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Floating 5-Tab Mobile Bottom Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-3 lg:hidden">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto mx-auto max-w-lg rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)]/95 p-1 shadow-[var(--sw-brutal-shadow)] backdrop-blur-md"
        >
          <div className="relative grid w-full grid-cols-5">
            {activeNavIndex >= 0 && (
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{ x: `${activeNavIndex * 100}%` }}
                transition={{
                  type: 'spring',
                  stiffness: 350,
                  damping: 22,
                  mass: 0.72,
                }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/5 p-0.5"
              >
                <div className="h-full w-full rounded-lg border-2 border-[#151515] bg-[#873B50] shadow-[2px_2px_0px_#151515]" />
              </motion.div>
            )}

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'relative z-10 flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-2 text-[9.5px] leading-tight font-bold tracking-tight transition-colors duration-200 sm:text-[10px]',
                      isActive
                        ? 'text-[#F7F2E8]'
                        : 'text-[var(--sw-text-muted)] hover:text-[var(--sw-text-primary)]',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'h-4 w-4 transition-transform duration-150',
                          isActive && 'scale-110',
                        )}
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <span className="max-w-full truncate">
                        {item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
      <Modal
        open={iosModalOpen}
        onClose={() => setIosModalOpen(false)}
        title="Install SpendWise"
        maxWidthClass="max-w-sm"
      >
        <p className="text-sm text-[var(--sw-text-primary,#0A0A0A)]">
          Tap the Share icon, then Add to Home Screen.
        </p>
        <div className="mt-4 flex justify-end">
          <Button type="button" variant="primary" size="sm" onClick={() => setIosModalOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
}
