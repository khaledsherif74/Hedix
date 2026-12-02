import { useCan } from '../hooks/usePermission';

export default function Can({ permission, children, fallback = null }) {
  const allowed = useCan(permission);
  return allowed ? children : fallback;
}
