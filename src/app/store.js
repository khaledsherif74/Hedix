import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from './api';
import { storeApi } from '../features/storefront/storeApi';
import authReducer from '../features/auth/authSlice';
import uiReducer from '../features/ui/uiSlice';

export function createStore(preloadedState) {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      [storeApi.reducerPath]: storeApi.reducer,
      auth: authReducer,
      ui: uiReducer,
    },
    preloadedState,
    middleware: (getDefault) => getDefault().concat(baseApi.middleware, storeApi.middleware),
  });
}

export const store = createStore();
