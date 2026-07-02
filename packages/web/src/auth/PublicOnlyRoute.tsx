import { Navigate, Outlet } from 'react-router-dom';
import { PageLoader } from '../components/ui';
import { useAuth } from './useAuth';

/** Solo para no autenticados (login/register); con sesión redirige a Home. */
export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
