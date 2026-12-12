import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

/**
 * Redirects already-authenticated users away from login/signup pages
 * without blocking public route rendering on session verification.
 */
export function PublicOnlyRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    const state = location.state as { from?: { pathname?: string; search?: string } } | null;
    const redirectTo = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
