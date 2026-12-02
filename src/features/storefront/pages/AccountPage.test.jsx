import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../../test/utils';
import * as api from '../storeApi';
import AccountPage from './AccountPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useRequestAccountCodeMutation: vi.fn(),
  useSignInAccountMutation: vi.fn(),
  useGetAccountQuery: vi.fn(),
  useUpdateAccountMutation: vi.fn(),
  useOpenAccountOrderMutation: vi.fn(),
  useSignOutAccountMutation: vi.fn(),
}));
const { setCountry } = vi.hoisted(() => ({ setCountry: vi.fn() }));
vi.mock('../storeContext', () => ({
  useStore: () => ({
    country: 'EG',
    setCountry,
    countries: [
      { code: 'EG', name: 'Egypt', currency: { code: 'EGP', exponent: 2 } },
      { code: 'TR', name: 'Türkiye', currency: { code: 'TRY', exponent: 2 } },
    ],
  }),
}));

const profile = {
  email: 'guest@example.com',
  locale: 'en',
  wallets: [{ currencyCode: 'EGP', balanceMinor: '12600' }],
  orders: [
    {
      code: 'ORD-00042',
      status: 'READY_FOR_PICKUP',
      totalMinor: '22000',
      currencyCode: 'EGP',
      createdAt: '2026-12-01T09:00:00Z',
      locationName: 'Heliopolis Grand',
      productName: 'Power bank',
      slotCode: 'B-07',
    },
  ],
};

describe('AccountPage (shopper profile)', () => {
  let requestCode;
  let signIn;
  let openOrder;
  beforeEach(() => {
    localStorage.clear();
    requestCode = vi.fn().mockResolvedValue({ data: { sent: true } });
    signIn = vi.fn().mockResolvedValue({ data: { token: 'hcs_' + 'x'.repeat(40) } });
    openOrder = vi.fn().mockResolvedValue({ data: { token: 'hot_' + 'y'.repeat(40) } });
    api.useRequestAccountCodeMutation.mockReturnValue([requestCode, {}]);
    api.useSignInAccountMutation.mockReturnValue([signIn, {}]);
    api.useUpdateAccountMutation.mockReturnValue([vi.fn()]);
    api.useOpenAccountOrderMutation.mockReturnValue([openOrder]);
    api.useSignOutAccountMutation.mockReturnValue([vi.fn()]);
    api.useGetAccountQuery.mockReturnValue({ data: profile, isLoading: false });
  });

  it('the country choice is on the profile page too', async () => {
    renderWithProviders(<AccountPage />);
    const select = screen.getByRole('combobox', { name: 'Country' });
    expect(select).toHaveValue('EG');
    await userEvent.selectOptions(select, 'TR');
    expect(setCountry).toHaveBeenCalledWith('TR');
  });

  it('language is on the profile page, even when signed out', async () => {
    renderWithProviders(<AccountPage />);
    const arabic = screen.getByRole('radio', { name: 'العربية' });
    await userEvent.click(arabic);
    expect(arabic).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('radio', { name: 'English' }));
  });

  it('signs in with an emailed code, then shows credit and orders with the box', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountPage />);
    await user.type(screen.getByLabelText('Email'), 'guest@example.com');
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    expect(requestCode).toHaveBeenCalledWith({ email: 'guest@example.com', locale: 'en' });
    await user.type(screen.getByLabelText('6-digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(signIn).toHaveBeenCalledWith({ email: 'guest@example.com', code: '123456' });
    expect(localStorage.getItem('hedix.customer')).toMatch(/^hcs_/);
    expect(await screen.findByText('EGP 126.00')).toBeInTheDocument();
    expect(screen.getByText('Power bank')).toBeInTheDocument();
    expect(screen.getByLabelText('Box B-07')).toBeInTheDocument();
    await user.click(screen.getByText('Power bank'));
    expect(openOrder).toHaveBeenCalledWith({
      token: expect.stringMatching(/^hcs_/),
      code: 'ORD-00042',
    });
  });

  it('an expired session goes back to the sign-in form', () => {
    localStorage.setItem('hedix.customer', 'hcs_' + 'z'.repeat(40));
    api.useGetAccountQuery.mockReturnValue({ error: { status: 401 }, isLoading: false });
    renderWithProviders(<AccountPage />);
    expect(screen.getByRole('button', { name: 'Send code' })).toBeInTheDocument();
    expect(localStorage.getItem('hedix.customer')).toBeNull();
  });
});
