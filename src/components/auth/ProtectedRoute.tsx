import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';
import { useAuth } from '@/hooks/useAuth';

/**
 * Guards application routes so only authenticated users can access them.
 */
export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
