import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Settings,
  User,
  X,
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
 * Responsive SaaS application shell with desktop sidebar, mobile drawer,
 * breadcrumbs, theme toggle, notifications popover, and authenticated profile menu.
 */
export function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const currentTitle = ROUTE_TITLES[location.pathname] ?? 'Workspace';
  const displayName =
    profile?.fullName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account';
  const displayEmail = profile?.email || user?.email || '';

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <Logo to="/" showSubtitle />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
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
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.875rem] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--sw-primary)]',
                    isActive
                      ? 'bg-[var(--sw-primary)] text-[#FCF1E9] shadow-sm shadow-[var(--sw-primary)]/25'
                      : 'text-[var(--sw-text-secondary)] hover:bg-[var(--sw-primary-soft)] hover:text-[var(--sw-text-primary)]',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] dark:bg-[var(--sw-surface-muted)] p-3.5 text-xs shadow-[var(--sw-shadow-sm)]">
        <p className="font-semibold text-[var(--sw-text-primary)] truncate">
          {displayName}
        </p>
        <p className="mt-0.5 text-[var(--sw-text-secondary)] truncate">
          {displayEmail}
        </p>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleLogout}
          className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[var(--sw-danger)] hover:underline cursor-pointer disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--sw-bg)] text-[var(--sw-text-primary)] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--sw-primary)] focus:px-4 focus:py-2 focus:text-[0.875rem] focus:font-semibold focus:text-[#FCF1E9] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-[var(--sw-border)] bg-[var(--sw-surface-muted)] dark:bg-[var(--sw-surface)]">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              aria-label="Mobile navigation drawer"
              className="relative z-10 h-full w-72 border-r border-[var(--sw-border)] bg-[var(--sw-surface-muted)] dark:bg-[var(--sw-surface)] shadow-xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--sw-border)] bg-[var(--sw-surface)]/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl border border-[var(--sw-border)] p-2 text-[var(--sw-text-primary)] hover:bg-[var(--sw-primary-soft)] lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[0.875rem] min-w-0">
                <Link
                  to="/"
                  className="hidden sm:inline text-[var(--sw-text-secondary)] hover:text-[var(--sw-text-primary)] transition-colors"
                >
                  SpendWise
                </Link>
                <ChevronRight
                  className="hidden sm:inline h-3.5 w-3.5 text-[var(--sw-text-secondary)]"
                  aria-hidden="true"
                />
                <span className="font-semibold truncate">{currentTitle}</span>
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <ThemeToggle compact />

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:bg-[var(--sw-primary-soft)]/50 hover:text-[var(--sw-text-primary)] transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--sw-accent)]" />
                </button>

                {notificationsOpen && (
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-4 shadow-lg"
                  >
                    <p className="text-[0.875rem] font-semibold">Notifications</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--sw-text-secondary)]">
                      Budget threshold alerts and activity notifications will
                      appear here once financial tables are connected.
                    </p>
                  </div>
                )}
              </div>

              {/* User Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotificationsOpen(false);
                  }}
                  aria-label="User profile menu"
                  aria-expanded={profileMenuOpen}
                  className="flex items-center gap-2 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-surface)] px-2.5 py-1.5 text-[0.875rem] hover:bg-[var(--sw-primary-soft)]/50 transition-colors cursor-pointer"
                >
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={displayName}
                      loading="lazy"
                      decoding="async"
                      className="h-6 w-6 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="sw-gradient-brand flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-[#FCF1E9]">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  )}
                  <span className="hidden sm:inline max-w-32 truncate text-xs font-medium">
                    {displayName}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--sw-border)] bg-[var(--sw-surface)] p-2 shadow-lg"
                  >
                    <div className="border-b border-[var(--sw-border)] px-3 py-2">
                      <p className="text-xs font-semibold truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[var(--sw-text-secondary)] truncate">
                        {displayEmail}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium hover:bg-[var(--sw-primary-soft)]"
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Settings</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--sw-danger)] hover:bg-[var(--sw-danger-soft)] cursor-pointer disabled:opacity-50"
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
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 outline-none">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
