import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './pages/LoginPage';
import { renderWithProviders } from '../../test/utils';

const anonymous = { auth: { status: 'anonymous', accessToken: null, user: null } };

describe('LoginPage', () => {
  it('shows required-field errors and sends nothing when the form is empty', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWithProviders(<LoginPage />, { preloadedState: anonymous });

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps the email and password inputs left-to-right (also in Arabic)', () => {
    renderWithProviders(<LoginPage />, { preloadedState: anonymous });
    expect(screen.getByLabelText(/Email/)).toHaveAttribute('dir', 'ltr');
    expect(screen.getByLabelText(/Password/)).toHaveAttribute('dir', 'ltr');
  });

  it('shows a splash instead of the form while the session is restoring', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.queryByLabelText(/Email/)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
