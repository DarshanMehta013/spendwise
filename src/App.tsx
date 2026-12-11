import { Component, lazy, Suspense, useEffect } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { cacheRoute, KNOWN_APP_ROUTES } from '@/lib/pwa/swRegistration';
import { OfflineFallbackPage } from '@/pages/OfflineFallbackPage';

const AuthPage = lazy(() =>
  import('@/pages/auth/AuthPage').then((m) => ({ default: m.AuthPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const DashboardPage = lazy(() =>
  import('@/pages/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
);
const TransactionsPage = lazy(() =>
  import('@/pages/transactions/TransactionsPage').then((m) => ({
    default: m.TransactionsPage,
  })),
);
const BudgetsPage = lazy(() =>
  import('@/pages/budgets/BudgetsPage').then((m) => ({
    default: m.BudgetsPage,
  })),
);
const AnalyticsPage = lazy(() =>
  import('@/pages/analytics/AnalyticsPage').then((m) => ({
    default: m.AnalyticsPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/pages/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);
const FoundationPage = lazy(() =>
  import('@/pages/FoundationPage').then((m) => ({
    default: m.FoundationPage,
  })),
);

function PwaRouteObserver() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine && KNOWN_APP_ROUTES.has(pathname)) {
      void cacheRoute(pathname);
    }
  }, [pathname]);

  return null;
}

interface ChunkErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
}

class ChunkLoadErrorBoundary extends Component<ChunkErrorBoundaryProps, ChunkErrorBoundaryState> {
  state: ChunkErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ChunkErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ChunkErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Handled via OfflineFallbackPage UI
  }

  render() {
    if (this.state.hasError) {
      return <OfflineFallbackPage onRetry={() => window.location.reload()} />;
    }
    return this.props.children;
  }
}

export function App() {
  const { pathname } = useLocation();

  return (
    <>
      <PwaRouteObserver />
      <ChunkLoadErrorBoundary resetKey={pathname}>
        <Suspense fallback={<AuthLoadingScreen />}>
          <Routes>
            <Route path="/foundation" element={<FoundationPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/offline" element={<OfflineFallbackPage />} />

            {/* Public-only auth routes (redirect authenticated users to /dashboard) */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/" element={<AuthPage />} />
              <Route path="/login" element={<AuthPage />} />
              <Route path="/register" element={<AuthPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Protected application routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/transactions" element={<TransactionsPage />} />
                <Route path="/budgets" element={<BudgetsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ChunkLoadErrorBoundary>
    </>
  );
}

export default App;
