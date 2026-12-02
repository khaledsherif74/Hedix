import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { canUseRefillApp, hasAdminAccess, selectStatus, selectUser } from '../authSlice';
import Splash from '../../../components/Splash';
import NoAccessPage from '../pages/NoAccessPage';

export default function RequireAuth() {
  const status = useSelector(selectStatus);
  const user = useSelector(selectUser);
  const location = useLocation();

  if (status === 'loading') return <Splash />;
  if (status !== 'authenticated')
    return <Navigate to="/login" replace state={{ from: location }} />;
  if (!hasAdminAccess(user)) {
    return canUseRefillApp(user) ? <Navigate to="/refill" replace /> : <NoAccessPage />;
  }
  return <Outlet />;
}
