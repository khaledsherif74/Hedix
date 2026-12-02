import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createStore } from '../app/store';

export const authedState = (permissions = ['countries:read'], over = {}) => ({
  auth: {
    status: 'authenticated',
    accessToken: 'token',
    user: {
      id: 'u1',
      email: 'a@b.co',
      fullName: 'Test User',
      locale: 'en',
      role: { id: 'r1', code: 'ANALYST', name: 'Analyst' },
      isGlobal: false,
      permissions,
      scopes: [],
      ...over,
    },
  },
});

export function renderWithProviders(ui, { preloadedState, route = '/' } = {}) {
  const store = createStore(preloadedState);
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </Provider>,
  );
  return { store, ...result };
}
