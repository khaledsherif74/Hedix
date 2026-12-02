import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import RequirePermission from './components/RequirePermission';
import Can from '../../components/Can';
import { authedState, renderWithProviders } from '../../test/utils';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<p>login page</p>} />
      <Route path="/refill" element={<p>staff app</p>} />
      <Route path="/admin" element={<RequireAuth />}>
        <Route index element={<p>secret admin</p>} />
        <Route
          path="countries"
          element={
            <RequirePermission permission="countries:read">
              <p>countries page</p>
            </RequirePermission>
          }
        />
      </Route>
    </Routes>
  );
}

describe('RequireAuth', () => {
  it('shows a splash while the session is being restored', () => {
    renderWithProviders(<App />, { route: '/admin' });
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('secret admin')).not.toBeInTheDocument();
  });

  it('redirects anonymous users to /login', () => {
    renderWithProviders(<App />, {
      route: '/admin',
      preloadedState: { auth: { status: 'anonymous', accessToken: null, user: null } },
    });
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('blocks signed-in users without any permission (Refill Staff)', () => {
    renderWithProviders(<App />, { route: '/admin', preloadedState: authedState([]) });
    expect(screen.getByText('No admin access')).toBeInTheDocument();
    expect(screen.queryByText('secret admin')).not.toBeInTheDocument();
  });

  it('sends Refill Staff (refill:operate only) to the staff app', () => {
    renderWithProviders(<App />, {
      route: '/admin',
      preloadedState: authedState(['refill:operate']),
    });
    expect(screen.getByText('staff app')).toBeInTheDocument();
    expect(screen.queryByText('secret admin')).not.toBeInTheDocument();
  });

  it('lets users with a permission in', () => {
    renderWithProviders(<App />, {
      route: '/admin',
      preloadedState: authedState(['countries:read']),
    });
    expect(screen.getByText('secret admin')).toBeInTheDocument();
  });
});

describe('RequirePermission', () => {
  it('shows the page when the permission is held', () => {
    renderWithProviders(<App />, {
      route: '/admin/countries',
      preloadedState: authedState(['countries:read']),
    });
    expect(screen.getByText('countries page')).toBeInTheDocument();
  });

  it('shows a forbidden page when it is not', () => {
    renderWithProviders(<App />, {
      route: '/admin/countries',
      preloadedState: authedState(['users:read']),
    });
    expect(screen.getByText('Not allowed')).toBeInTheDocument();
    expect(screen.queryByText('countries page')).not.toBeInTheDocument();
  });
});

describe('Can', () => {
  it('renders children only with the permission, else the fallback', () => {
    const state = authedState(['countries:write']);
    const { unmount } = renderWithProviders(
      <Can permission="countries:write" fallback={<p>nope</p>}>
        <p>allowed</p>
      </Can>,
      { preloadedState: state },
    );
    expect(screen.getByText('allowed')).toBeInTheDocument();
    unmount();

    renderWithProviders(
      <Can permission="users:write" fallback={<p>nope</p>}>
        <p>allowed</p>
      </Can>,
      { preloadedState: state },
    );
    expect(screen.getByText('nope')).toBeInTheDocument();
  });
});
