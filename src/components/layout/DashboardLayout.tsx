import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Settings,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/hooks/useAuth';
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
 * Responsive Wise-inspired application shell with 240px desktop sidebar,
 * 5-tab mobile bottom navigation bar, outside-click closing popovers,
 * breadcrumbs, theme toggle, and authenticated profile menu.
 */
export function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const currentTitle = ROUTE_TITLES[location.pathname] ?? 'Workspace';
  const displayName =
    profile?.fullName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account';
  const displayEmail = profile?.email || user?.email || '';

  useEffect(() => {
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false);
      }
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
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--sw-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--sw-primary-ink)]"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 border-r border-[var(--sw-border)] bg-[var(--sw-surface)]">
        <div className="sticky top-0 flex h-screen flex-col justify-between p-4">
          <div className="space-y-6">
            <div className="px-2 pt-1">
              <Logo to="/" showSubtitle />
            </div>

            <nav aria-label="Workspace navigation" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--sw-focus-ring)]',
                        isActive
                          ? 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]'
                          : 'text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]',
                      )
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="rounded-[var(--sw-radius-lg)] border border-[var(--sw-border)] bg-[var(--sw-surface-muted)] p-3.5 text-xs">
            <p className="font-semibold text-[var(--sw-text-primary)] truncate">
              {displayName}
            </p>
            <p className="mt-0.5 text-[var(--sw-text-muted)] truncate">
              {displayEmail}
            </p>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleLogout}
              className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[var(--sw-expense)] hover:underline cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden shrink-0">
                <Logo to="/dashboard" />
              </div>

              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-1.5 text-sm min-w-0">
                <Link
                  to="/"
                  className="text-[var(--sw-text-muted)] hover:text-[var(--sw-text-primary)] transition-colors"
                >
                  SpendWise
                </Link>
                <ChevronRight
                  className="h-3.5 w-3.5 text-[var(--sw-text-muted)]"
                  aria-hidden="true"
                />
                <span className="font-semibold text-[var(--sw-text-primary)] truncate">
                  {currentTitle}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <ThemeToggle compact />

              {/* Notifications Popover */}
              <div ref={notificationsRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)] transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--sw-primary)]" />
                </button>

                {notificationsOpen && (
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="absolute right-0 mt-2 w-72 rounded-[var(--sw-radius-lg)] border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 shadow-[var(--sw-shadow-popover)]"
                  >
                    <p className="text-sm font-semibold text-[var(--sw-text-primary)]">
                      Notifications
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--sw-text-secondary)]">
                      You&apos;re all caught up. Budget threshold alerts and
                      recurring activity reminders will appear here.
                    </p>
                  </div>
                )}
              </div>

              {/* User Profile Menu */}
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotificationsOpen(false);
                  }}
                  aria-label="User profile menu"
                  aria-expanded={profileMenuOpen}
                  className="flex h-9 items-center gap-2 rounded-full border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 text-sm hover:bg-[var(--sw-surface-muted)] transition-colors cursor-pointer"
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
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  )}
                  <span className="hidden sm:inline max-w-32 truncate text-xs font-semibold text-[var(--sw-text-primary)]">
                    {displayName}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-56 rounded-[var(--sw-radius-lg)] border border-[var(--sw-border)] bg-[var(--sw-surface)] p-2 shadow-[var(--sw-shadow-popover)]"
                  >
                    <div className="border-b border-[var(--sw-border)] px-3 py-2">
                      <p className="text-xs font-semibold text-[var(--sw-text-primary)] truncate">
                        {displayName}
                      </p>
                      <p className="text-xs text-[var(--sw-text-muted)] truncate">
                        {displayEmail}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2 rounded-[var(--sw-radius-md)] px-3 py-2 text-xs font-medium text-[var(--sw-text-primary)] hover:bg-[var(--sw-surface-muted)]"
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Settings</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-[var(--sw-radius-md)] px-3 py-2 text-xs font-medium text-[var(--sw-expense)] hover:bg-[var(--sw-expense-soft)] cursor-pointer disabled:opacity-50"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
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
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 outline-none">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* 5-Tab Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--sw-border)] bg-[var(--sw-surface-elevated)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'text-[var(--sw-primary-ink)] dark:text-[var(--sw-primary)] font-semibold'
                      : 'text-[var(--sw-text-muted)] hover:text-[var(--sw-text-primary)]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                        isActive && 'bg-[var(--sw-primary)] text-[var(--sw-primary-ink)]',
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="truncate max-w-full px-1">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
