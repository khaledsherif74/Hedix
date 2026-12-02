import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import {
  useCheckPromoMutation,
  useCheckWalletMutation,
  useGetMachinePageQuery,
  useRequestWalletCodeMutation,
  useStartCheckoutMutation,
} from '../storeApi';
import CheckoutPage from './CheckoutPage';
import Price from '../components/Price';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetMachinePageQuery: vi.fn(),
  useStartCheckoutMutation: vi.fn(),
  useRequestWalletCodeMutation: vi.fn(),
  useCheckWalletMutation: vi.fn(),
  useCheckPromoMutation: vi.fn(),
}));

const currency = { code: 'EGP', exponent: 2 };
const item = {
  variantId: '11111111-1111-4111-8111-111111111111',
  productId: 'p1',
  code: 'PRD-00001',
  name: 'Power bank',
  attributes: {},
  imageUrl: null,
  priceMinor: '18700',
  listPriceMinor: '22000',
  currencyCode: 'EGP',
  available: 2,
};
const quote = {
  currencyCode: 'EGP',
  listMinor: '22000',
  autoDiscountMinor: '3300',
  autoPromotionName: 'Winter sale',
  codeDiscountMinor: '1870',
  code: 'SUMMER10',
  totalMinor: '16830',
};
let checkPromo;
let checkout;

beforeEach(() => {
  useGetMachinePageQuery.mockReturnValue({
    data: {
      machine: {
        code: 'EG-001',
        online: true,
        purchasable: true,
        locationName: 'Nile Hotel',
        city: 'Cairo',
        timezone: 'Africa/Cairo',
      },
      country: { code: 'EG', name: 'Egypt', currency },
      items: [item],
      reservation: { minLeadMinutes: 30, maxDaysAhead: 7, graceMinutes: 15 },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
  useRequestWalletCodeMutation.mockReturnValue([vi.fn(), { isLoading: false }]);
  useCheckWalletMutation.mockReturnValue([vi.fn(), { isLoading: false }]);
  checkout = vi.fn(() => ({
    unwrap: () =>
      Promise.resolve({
        order: { id: 'o1', code: 'ORD-10001', status: 'PAYMENT_PENDING' },
        accessToken: 'hot_secret_token_value_123',
        payment: { providerRef: 'mock_abc', checkoutUrl: 'http://x' },
      }),
  }));
  useStartCheckoutMutation.mockReturnValue([checkout, { isLoading: false }]);
  checkPromo = vi.fn(() => ({ unwrap: () => Promise.resolve(quote) }));
  useCheckPromoMutation.mockReturnValue([checkPromo, { isLoading: false }]);
});

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/m/:code/buy/:variantId" element={<CheckoutPage />} />
      <Route path="/orders/:code" element={<p>order page</p>} />
    </Routes>,
    { route: `/m/EG-001/buy/${item.variantId}` },
  );

describe('Price', () => {
  it('crosses out the list price before a sale price', () => {
    renderWithProviders(<Price minor="18700" listMinor="22000" currency={currency} />);
    expect(screen.getByText('EGP 220.00').tagName).toBe('S');
    expect(screen.getByText('EGP 187.00')).toBeInTheDocument();
  });
});

describe('Checkout with a promotion code', () => {
  it('applies a code, shows the breakdown and sends it with the order', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText(/Email/), 'buyer@example.com');
    await user.type(screen.getByLabelText('Promotion code'), 'summer10');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(checkPromo).toHaveBeenCalledWith({
      machineCode: 'EG-001',
      variantId: item.variantId,
      code: 'summer10',
      email: 'buyer@example.com',
    });
    expect(await screen.findByText('Code SUMMER10 applied')).toBeInTheDocument();
    expect(screen.getByText('Winter sale')).toBeInTheDocument();
    expect(screen.getByText('-EGP 18.70')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Your item' });
    expect(within(summary).getByText('EGP 168.30')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(checkout.mock.calls[0][0]).toMatchObject({ promoCode: 'SUMMER10' });
  });

  it('explains a refused code and sends no code', async () => {
    checkPromo = vi.fn(() => ({
      unwrap: () =>
        Promise.reject({
          status: 409,
          data: { error: { code: 'CONFLICT', message: 'x', details: { reason: 'PROMO_USED_UP' } } },
        }),
    }));
    useCheckPromoMutation.mockReturnValue([checkPromo, { isLoading: false }]);
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText('Promotion code'), 'GONE');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('This code has been fully used.')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Email/), 'buyer@example.com');
    await user.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(checkout.mock.calls[0][0].promoCode).toBeUndefined();
  });
});
