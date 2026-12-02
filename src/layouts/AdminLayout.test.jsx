import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import AdminLayout from './AdminLayout';
import { authedState, renderWithProviders } from '../test/utils';

const PERMS = ['machines:read', 'inventory:read', 'users:read', 'countries:read'];

function setup(route, permissions = PERMS) {
  return renderWithProviders(
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<p>overview page</p>} />
        <Route path="*" element={<p>some page</p>} />
      </Route>
    </Routes>,
    { preloadedState: authedState(permissions), route },
  );
}

describe('AdminLayout (Atlas shell)', () => {
  it('shows only the tabs the user may use and marks the active one', () => {
    setup('/admin/machines');
    const nav = screen.getAllByRole('navigation', { name: 'Menu' })[0];
    const links = within(nav).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      'Overview',
      'Business',
      'Machine Ops',
      'System',
    ]);
    expect(within(nav).getByRole('link', { name: 'Machine Ops' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });

  it('lists the sub-tabs of the active tab with the current page marked', () => {
    setup('/admin/inventory/units');
    const sub = screen.getByRole('navigation', { name: 'Sections' });
    expect(
      within(sub)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Machines', 'Stock', 'Units', 'Movements', 'Warehouses']);
    expect(within(sub).getByRole('link', { name: 'Units' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('hides the sub-tab row when the tab has a single page', () => {
    setup('/admin', ['users:read']);
    expect(screen.queryByRole('navigation', { name: 'Sections' })).toBeNull();
    expect(screen.getByText('overview page')).toBeInTheDocument();
  });

  it('opens the mobile menu drawer and closes it again', async () => {
    const user = userEvent.setup();
    setup('/admin');
    expect(screen.queryByRole('complementary')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const drawer = screen.getByRole('complementary');
    expect(within(drawer).getByRole('link', { name: 'Users' })).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('shows the user initials and has a sign-out button', () => {
    setup('/admin');
    expect(screen.getByText('TU')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });
});
