import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../test/utils';
import RequireRefillAccess from './RequireRefillAccess';

const App = () => (
  <Routes>
    <Route path="/login" element={<p>login page</p>} />
    <Route path="/refill" element={<RequireRefillAccess />}>
      <Route index element={<p>staff home</p>} />
    </Route>
  </Routes>
);

describe('RequireRefillAccess', () => {
  it('sends anonymous visitors to the login', () => {
    renderWithProviders(<App />, {
      route: '/refill',
      preloadedState: { auth: { status: 'anonymous', accessToken: null, user: null } },
    });
    expect(screen.getByText('login page')).toBeInTheDocument();
  });
  it('lets people with refill:operate in', () => {
    renderWithProviders(<App />, {
      route: '/refill',
      preloadedState: authedState(['refill:operate']),
    });
    expect(screen.getByText('staff home')).toBeInTheDocument();
  });
  it('turns away people without it', () => {
    renderWithProviders(<App />, {
      route: '/refill',
      preloadedState: authedState(['machines:read']),
    });
    expect(screen.queryByText('staff home')).not.toBeInTheDocument();
    expect(screen.getByText('No admin access')).toBeInTheDocument();
  });
});
