import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { selectUser } from '../features/auth/authSlice';

export function usePermissions() {
  const user = useSelector(selectUser);
  return useMemo(() => new Set((user && user.permissions) || []), [user]);
}

export function useCan(permission) {
  return usePermissions().has(permission);
}
