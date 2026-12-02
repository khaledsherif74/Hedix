import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authedState, renderWithProviders } from '../../../test/utils';
import { useChangePasswordMutation, useUpdateMeMutation } from '../../auth/authApi';
import ProfilePage from './ProfilePage';

vi.mock('../../auth/authApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useUpdateMeMutation: vi.fn(),
  useChangePasswordMutation: vi.fn(),
}));

let updateMe;
let changePassword;
beforeEach(() => {
  updateMe = vi.fn().mockResolvedValue({ data: {} });
  changePassword = vi.fn().mockResolvedValue({ data: null });
  useUpdateMeMutation.mockReturnValue([updateMe, { isLoading: false }]);
  useChangePasswordMutation.mockReturnValue([changePassword, { isLoading: false }]);
});

const renderPage = () => renderWithProviders(<ProfilePage />, { preloadedState: authedState() });

describe('ProfilePage (own profile)', () => {
  it('saves a new name', async () => {
    renderPage();
    const name = screen.getByLabelText(/Full name/);
    await userEvent.clear(name);
    await userEvent.type(name, 'Mona Ali ');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(updateMe).toHaveBeenCalledWith({ fullName: 'Mona Ali' });
  });

  it('refuses two different new passwords before calling the server', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/Current password/), 'old-password-1');
    await userEvent.type(screen.getByLabelText(/^New password/), 'Brand-New-Password-9');
    await userEvent.type(screen.getByLabelText(/Repeat the new password/), 'Something-Else-9');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(screen.getByRole('alert')).toHaveTextContent('not the same');
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('changes the password', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/Current password/), 'old-password-1');
    await userEvent.type(screen.getByLabelText(/^New password/), 'Brand-New-Password-9');
    await userEvent.type(screen.getByLabelText(/Repeat the new password/), 'Brand-New-Password-9');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'old-password-1',
      newPassword: 'Brand-New-Password-9',
    });
  });
});
