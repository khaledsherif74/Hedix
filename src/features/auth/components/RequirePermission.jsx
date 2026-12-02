import { useCan } from '../../../hooks/usePermission';
import ForbiddenPage from '../../admin/pages/ForbiddenPage';

export default function RequirePermission({ permission, children }) {
  const allowed = useCan(permission);
  return allowed ? children : <ForbiddenPage />;
}
