import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { loadOrderToken, loadPaymentOrder } from '../orderRules';
import {
  useCheckWalletMutation,
  useGetMachinePageQuery,
  useRequestWalletCodeMutation,
  useStartCheckoutMutation,
} from '../storeApi';
import CheckoutPage from './CheckoutPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetMachinePageQuery: vi.fn(),
  useStartCheckoutMutation: vi.fn(),
  useRequestWalletCodeMutation: vi.fn(),
  useCheckWalletMutation: vi.fn(),
}));

const egypt = { code: 'EG', name: 'Egypt', currency: { code: 'EGP', exponent: 2 } };
const machine = {
  code: 'EG-001',
  online: true,
  purchasable: true,
  locationName: 'Heliopolis Grand',
  city: 'Cairo',
  partnerName: null,
  timezone: 'Africa/Cairo',
};
const item = {
  variantId: '11111111-1111-4111-8111-111111111111',
  productId: 'p1',
  code: 'PRD-00001',
  name: 'Power bank',
  attributes: { color: 'Black' },
  imageUrl: null,
  priceMinor: '125000',
  currencyCode: 'EGP',
  available: 2,
};
const refetch = vi.fn();
const pageData = (over = {}) => ({
  data: {
    machine,
    country: egypt,
    items: [item],
    reservation: { minLeadMinutes: 30, maxDaysAhead: 7, graceMinutes: 20 },
    ...over,
  },
  isLoading: false,
  isError: false,
  refetch,
});
const conflict = (reason) => ({
  status: 409,
  data: { error: { code: 'CONFLICT', message: 'x', details: { reason } } },
});

let checkout;
const respond = (fn) => {
  checkout = vi.fn((args) => ({ unwrap: () => fn(args) }));
  useStartCheckoutMutation.mockReturnValue([checkout, { isLoading: false }]);
};

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/m/:code/buy/:variantId" element={<CheckoutPage />} />
      <Route path="/orders/:code" element={<p>order page</p>} />
    </Routes>,
    { route: `/m/EG-001/buy/${item.variantId}` },
  );

const buy = async (email = 'buyer@example.com') => {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText(/Email/), email);
  await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
  return user;
};

const requestCode = vi.fn(() => ({ unwrap: () => Promise.resolve({ sent: true }) }));
let checkWallet;
const walletHas = (balanceMinor) => {
  checkWallet = vi.fn(() => ({
    unwrap: () => Promise.resolve({ items: [{ currencyCode: 'EGP', balanceMinor }] }),
  }));
  useCheckWalletMutation.mockReturnValue([checkWallet, { isLoading: false }]);
};

beforeEach(() => {
  requestCode.mockClear();
  useRequestWalletCodeMutation.mockReturnValue([requestCode, { isLoading: false }]);
  walletHas('0');
  sessionStorage.clear();
  refetch.mockReset();
  useGetMachinePageQuery.mockReturnValue(pageData());
  respond(async () => ({
    order: { id: 'o1', code: 'ORD-10001', status: 'PAYMENT_PENDING' },
    accessToken: 'hot_secret_token_value_123',
    payment: { providerRef: 'mock_abc', checkoutUrl: 'http://localhost/pay/mock/mock_abc' },
  }));
});

describe('CheckoutPage', () => {
  it('shows what is bought, its price and where to pick it up', () => {
    renderPage();
    const summary = screen.getByRole('region', { name: 'Your item' });
    expect(summary).toHaveTextContent('Power bank');
    expect(summary).toHaveTextContent('Black');
    expect(summary).toHaveTextContent('EGP 1,250.00');
    expect(summary).toHaveTextContent('Heliopolis Grand');
  });

  it('asks for a valid email and sends nothing without one', async () => {
    renderPage();
    await buy('not-an-email');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address.');
    expect(checkout).not.toHaveBeenCalled();
  });

  it('starts the checkout with an idempotency key and no price, then opens the order', async () => {
    renderPage();
    await buy();
    expect(checkout).toHaveBeenCalledTimes(1);
    const args = checkout.mock.calls[0][0];
    expect(args).toEqual({
      idempotencyKey: expect.stringMatching(/^[A-Za-z0-9_-]{8,100}$/),
      machineCode: 'EG-001',
      variantId: item.variantId,
      email: 'buyer@example.com',
      locale: 'en',
    });
    expect(await screen.findByText('order page')).toBeInTheDocument();
    expect(loadOrderToken('ORD-10001')).toBe('hot_secret_token_value_123');
    expect(loadPaymentOrder('mock_abc')).toBe('ORD-10001');
  });

  it('reuses the same key when the same attempt is retried after a network error', async () => {
    respond(async () => {
      throw { status: 'FETCH_ERROR' };
    });
    renderPage();
    const user = await buy();
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(checkout).toHaveBeenCalledTimes(2);
    expect(checkout.mock.calls[1][0].idempotencyKey).toBe(checkout.mock.calls[0][0].idempotencyKey);
  });

  it('uses a new key once the email changes', async () => {
    respond(async () => {
      throw { status: 'FETCH_ERROR' };
    });
    renderPage();
    const user = await buy('a@example.com');
    await user.clear(screen.getByLabelText(/Email/));
    await buy('b@example.com');
    expect(checkout.mock.calls[1][0].idempotencyKey).not.toBe(
      checkout.mock.calls[0][0].idempotencyKey,
    );
  });

  it.each([
    ['SOLD_OUT', 'just sold out'],
    ['MACHINE_UNAVAILABLE', 'not taking orders'],
    ['NOT_FOR_SALE', 'not for sale'],
    ['HOLD_EXPIRED', 'reservation ran out'],
  ])('explains %s and refreshes the machine', async (reason, text) => {
    respond(async () => {
      throw conflict(reason);
    });
    renderPage();
    await buy();
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(refetch).toHaveBeenCalled();
    expect(screen.queryByText('order page')).not.toBeInTheDocument();
  });

  it('explains a payment that could not start', async () => {
    respond(async () => {
      throw { status: 503, data: { error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } } };
    });
    renderPage();
    await buy();
    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was charged');
  });

  it('offers no form when the product is gone or the machine cannot sell', () => {
    useGetMachinePageQuery.mockReturnValue(pageData({ items: [{ ...item, available: 0 }] }));
    const { unmount } = renderPage();
    expect(screen.queryByRole('button', { name: 'Continue to payment' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('just sold out');
    unmount();

    useGetMachinePageQuery.mockReturnValue(
      pageData({ machine: { ...machine, online: false, purchasable: false } }),
    );
    renderPage();
    expect(screen.queryByRole('button', { name: 'Continue to payment' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('offline');
  });

  it('says so when the product is no longer in the machine', () => {
    useGetMachinePageQuery.mockReturnValue(pageData({ items: [] }));
    renderPage();
    expect(screen.getByText('This product is no longer in this machine.')).toBeInTheDocument();
  });

  describe('Phase 7', () => {
    it('reserves for later: the time is read in the machine time zone and sent in UTC', async () => {
      const user = userEvent.setup();
      renderPage();
      await user.click(screen.getByRole('radio', { name: 'Reserve for later' }));
      const field = screen.getByLabelText('Pickup time');
      expect(screen.getByText(/Africa\/Cairo/)).toHaveTextContent('20 minutes');
      fireEvent.change(field, { target: { value: '' } });
      await buy();
      expect(checkout).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent('valid pickup time');
      fireEvent.change(field, { target: { value: '2026-12-01T14:30' } });
      await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
      expect(checkout.mock.calls[0][0].pickupAt).toBe('2026-12-01T12:30:00.000Z');
    });

    it('pays with credit after a code, when it covers the price', async () => {
      const user = userEvent.setup();
      walletHas('125000');
      renderPage();
      await user.type(screen.getByLabelText(/Email/), 'buyer@example.com');
      await user.click(screen.getByRole('button', { name: 'Use my Hedix credit' }));
      await user.click(screen.getByRole('button', { name: 'Email me a code' }));
      expect(requestCode).toHaveBeenCalledWith({ email: 'buyer@example.com', locale: 'en' });
      await user.type(await screen.findByLabelText('Code from the email'), '123456');
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(await screen.findByText(/covers this price/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Pay with my credit' }));
      expect(checkout.mock.calls[0][0]).toMatchObject({ walletCode: '123456' });
      expect(checkout.mock.calls[0][0]).not.toHaveProperty('pickupAt');
    });

    it('does not use credit that does not cover the price', async () => {
      const user = userEvent.setup();
      walletHas('1000');
      renderPage();
      await user.type(screen.getByLabelText(/Email/), 'buyer@example.com');
      await user.click(screen.getByRole('button', { name: 'Use my Hedix credit' }));
      await user.click(screen.getByRole('button', { name: 'Email me a code' }));
      await user.type(await screen.findByLabelText('Code from the email'), '123456');
      await user.click(screen.getByRole('button', { name: 'Check' }));
      expect(await screen.findByText(/does not cover the whole price/)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
      expect(checkout.mock.calls[0][0]).not.toHaveProperty('walletCode');
    });

    it.each([
      ['PICKUP_TOO_SOON', 'too soon'],
      ['WALLET_CODE_INVALID', 'wrong or has expired'],
      ['WALLET_INSUFFICIENT', 'does not cover this price'],
    ])('explains %s', async (reason, text) => {
      respond(async () => {
        throw conflict(reason);
      });
      renderPage();
      await buy();
      expect(await screen.findByRole('alert')).toHaveTextContent(text);
    });
  });
});
