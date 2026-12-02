import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { loadOrderToken, saveOrderToken } from '../orderRules';
import { useGetOrderQuery } from '../storeApi';
import { StoreContext } from '../storeContext';
import OrderPage from './OrderPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetOrderQuery: vi.fn(),
}));

const egypt = { code: 'EG', name: 'Egypt', currency: { code: 'EGP', exponent: 2 } };
const ctx = { country: 'EG', countryInfo: egypt, countries: [egypt], setCountry: vi.fn() };
const TOKEN = 'hot_secret_token_value_123';

const order = (over = {}) => ({
  code: 'ORD-10001',
  status: 'PAYMENT_PENDING',
  totalMinor: '125000',
  currencyCode: 'EGP',
  holdExpiresAt: new Date(Date.now() + 9 * 60 * 1000 + 30000).toISOString(),
  paidAt: null,
  email: 'b***@example.com',
  machine: { code: 'EG-001', locationName: 'Heliopolis Grand', city: 'Cairo' },
  item: { productName: 'Power bank', sku: 'SKU-1', boxCode: 'B-07', priceMinor: '125000' },
  payment: { checkoutUrl: 'http://localhost:3000/pay/mock/mock_abc' },
  ...over,
});
const ok = (data) => ({ data, isLoading: false, isError: false, refetch: vi.fn() });

function Where() {
  const loc = useLocation();
  return <span data-testid="where">{`${loc.pathname}${loc.search}`}</span>;
}

const renderPage = (route = '/orders/ORD-10001') =>
  renderWithProviders(
    <StoreContext.Provider value={ctx}>
      <Routes>
        <Route
          path="/orders/:code"
          element={
            <>
              <OrderPage />
              <Where />
            </>
          }
        />
      </Routes>
    </StoreContext.Provider>,
    { route },
  );

beforeEach(() => {
  sessionStorage.clear();
  useGetOrderQuery.mockReset();
  useGetOrderQuery.mockReturnValue(ok(order()));
});

describe('OrderPage', () => {
  it('takes the token from the email link, keeps it in this tab and removes it from the address', () => {
    renderPage(`/orders/ORD-10001?t=${TOKEN}`);
    expect(useGetOrderQuery).toHaveBeenCalledWith(
      { code: 'ORD-10001', token: TOKEN },
      expect.objectContaining({ skip: false }),
    );
    expect(loadOrderToken('ORD-10001')).toBe(TOKEN);
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/orders\/ORD-10001$/);
  });

  it('uses the token kept from checkout', () => {
    saveOrderToken('ORD-10001', TOKEN);
    renderPage();
    expect(useGetOrderQuery).toHaveBeenCalledWith(
      { code: 'ORD-10001', token: TOKEN },
      expect.objectContaining({ skip: false }),
    );
  });

  it('asks for the email link when there is no token, and calls nothing', () => {
    renderPage();
    expect(screen.getByText('Open your order from the link in your email.')).toBeInTheDocument();
    expect(useGetOrderQuery).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ skip: true }),
    );
  });

  it('shows a pending payment: step, countdown, pay button and summary, and keeps polling', () => {
    saveOrderToken('ORD-10001', TOKEN);
    renderPage();
    expect(screen.getByRole('heading', { name: 'Waiting for your payment' })).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent(/9:(29|30)/);
    expect(screen.getByRole('link', { name: 'Pay now' })).toHaveAttribute(
      'href',
      expect.stringContaining('/pay/mock/mock_abc'),
    );
    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(summary).toHaveTextContent('Power bank');
    expect(summary).toHaveTextContent('EGP 1,250.00');
    expect(summary).toHaveTextContent('b***@example.com');
    expect(summary).not.toHaveTextContent('B-07');
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Reserved');
    expect(useGetOrderQuery).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pollingInterval: 5000 }),
    );
  });

  it('shows the box when the order is ready for pickup, and stops polling', () => {
    saveOrderToken('ORD-10001', TOKEN);
    useGetOrderQuery.mockReturnValue(
      ok(order({ status: 'READY_FOR_PICKUP', holdExpiresAt: null, payment: null })),
    );
    renderPage();
    expect(screen.getByRole('heading', { name: 'Ready for pickup' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('box B-07 at Heliopolis Grand');
    expect(screen.getByRole('region', { name: 'Order summary' })).toHaveTextContent('B-07');
    expect(screen.queryByRole('link', { name: 'Pay now' })).not.toBeInTheDocument();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(useGetOrderQuery).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pollingInterval: 0 }),
    );
  });

  it.each([
    ['PAYMENT_FAILED', 'Payment failed', 'nothing was charged'],
    ['HOLD_EXPIRED', 'Reservation expired', 'time to pay ran out'],
    ['REVIEW_REQUIRED', 'We are checking your payment', 'quick check'],
    ['REFUND_PENDING', 'Your money will be refunded', 'we will refund it'],
  ])('explains %s without steps, timer or pay button', (status, title, text) => {
    saveOrderToken('ORD-10001', TOKEN);
    useGetOrderQuery.mockReturnValue(ok(order({ status, holdExpiresAt: null, payment: null })));
    renderPage();
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.queryByRole('list', { name: 'Order progress' })).not.toBeInTheDocument();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Pay now' })).not.toBeInTheDocument();
  });

  it('says it cannot open an order with a wrong token', () => {
    saveOrderToken('ORD-10001', TOKEN);
    useGetOrderQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 404, data: { error: { code: 'NOT_FOUND', message: 'x' } } },
    });
    renderPage();
    expect(screen.getByText('We could not open this order.')).toBeInTheDocument();
  });

  it('shows a reservation window in the machine time zone and the reserved text', () => {
    saveOrderToken('ORD-10001', TOKEN);
    useGetOrderQuery.mockReturnValue(
      ok(
        order({
          status: 'READY_FOR_PICKUP',
          holdExpiresAt: null,
          payment: null,
          machine: {
            code: 'EG-001',
            locationName: 'Heliopolis Grand',
            city: 'Cairo',
            timezone: 'Africa/Cairo',
          },
          reservation: {
            pickupAt: '2026-12-01T12:30:00Z',
            windowEndsAt: '2026-12-01T12:45:00Z',
            status: 'RESERVED',
          },
        }),
      ),
    );
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('reserved in box B-07');
    expect(screen.getByText(/2:30\s?PM.*2:45\s?PM/)).toBeInTheDocument();
  });

  it('explains an expired reservation refunded to credit', () => {
    saveOrderToken('ORD-10001', TOKEN);
    useGetOrderQuery.mockReturnValue(
      ok(
        order({
          status: 'REFUNDED',
          holdExpiresAt: null,
          payment: null,
          refund: {
            amountMinor: '125000',
            currencyCode: 'EGP',
            method: 'WALLET',
            reason: 'RESERVATION_EXPIRED',
            createdAt: '2026-12-01T12:46:00Z',
          },
        }),
      ),
    );
    renderPage();
    expect(screen.getByRole('heading', { name: 'Refunded to your credit' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'reservation was cancelled and EGP 1,250.00 was added to your Hedix credit',
    );
  });
});
