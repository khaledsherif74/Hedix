import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { bootstrapSession } from '../authSlice';

export default function AuthBootstrap() {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(bootstrapSession());
  }, [dispatch]);
  return <Outlet />;
}
