import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Splash from '../../components/Splash';
import { selectStatus } from '../auth/authSlice';
import NoAccessPage from '../auth/pages/NoAccessPage';
import { useCan } from '../../hooks/usePermission';

export default function RequireRefillAccess() {
  const status = useSelector(selectStatus);
  const location = useLocation();
  const allowed = useCan('refill:operate');
  if (status === 'loading') return <Splash />;
  if (status !== 'authenticated')
    return <Navigate to="/login" replace state={{ from: location }} />;
  if (!allowed) return <NoAccessPage />;
  return <Outlet />;
}
