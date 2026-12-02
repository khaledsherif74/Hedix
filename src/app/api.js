import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { withReauth } from './reauth';
import { refreshSession } from './session';
import { sessionStarted, loggedOut } from '../features/auth/authSlice';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api/v1',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) headers.set('authorization', `Bearer ${token}`);
    headers.set('x-hedix-client', 'web');
    return headers;
  },
});

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: withReauth(rawBaseQuery, {
    refresh: refreshSession,
    onRefreshed: (api, session) => api.dispatch(sessionStarted(session)),
    onLoggedOut: (api) => {
      api.dispatch(loggedOut());
      api.dispatch(baseApi.util.resetApiState());
    },
  }),
  tagTypes: [
    'Country',
    'Partner',
    'Location',
    'User',
    'Role',
    'Setting',
    'Audit',
    'Category',
    'Product',
    'PriceBook',
    'Pricing',
    'PriceChange',
    'Finance',
    'Expense',
    'FinanceLock',
    'FinanceFee',
    'Price',
    'Warehouse',
    'Unit',
    'Stock',
    'Machine',
    'MachineEvents',
    'Refill',
    'Order',
    'Wallet',
    'Promotion',
    'Template',
  ],
  endpoints: () => ({}),
});
