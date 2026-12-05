import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../store/authStore';

/**
 * Blocks the admin area for anyone who is not an authenticated admin.
 * The backend also enforces `restrictTo('admin')` on every admin endpoint, so
 * this is defence-in-depth for the UI, not the only line of protection.
 */
export const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Checking your session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};
