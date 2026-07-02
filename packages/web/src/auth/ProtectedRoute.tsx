import { Navigate, Outlet } from 'react-router-dom';
import { PageLoader } from '../components/ui';
import { useAuth } from './useAuth';

/** Solo deja pasar con sesión; si no, redirige a /login. */
export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
