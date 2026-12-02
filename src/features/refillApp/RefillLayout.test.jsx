import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../test/utils';
import RefillLayout from './RefillLayout';
import { loadLastKnown, saveLastKnown } from './lastKnown';

const logout = vi.fn();
vi.mock('../auth/authApi', () => ({ useLogoutMutation: () => [logout, { isLoading: false }] }));

const renderLayout = () =>
  renderWithProviders(
    <Routes>
      <Route path="/refill" element={<RefillLayout />}>
        <Route index element={<p>staff home</p>} />
      </Route>
    </Routes>,
    { preloadedState: authedState(['refill:operate']), route: '/refill' },
  );

beforeEach(() => {
  localStorage.clear();
  logout.mockReset();
  logout.mockResolvedValue({});
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

describe('RefillLayout', () => {
  it('shows the app name, the page and the connection state', () => {
    renderLayout();
    expect(screen.getByText('Refill')).toBeInTheDocument();
    expect(screen.getByText('staff home')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Online' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByText('Online')).toBeInTheDocument();
  });

  it('signing out wipes what was kept on the phone', async () => {
    const user = userEvent.setup();
    saveLastKnown('u1', { id: 's1', slots: [], scans: [] });
    expect(loadLastKnown('u1', 's1')).not.toBeNull();
    renderLayout();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalled();
    expect(loadLastKnown('u1', 's1')).toBeNull();
  });
});
