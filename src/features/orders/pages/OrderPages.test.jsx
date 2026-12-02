import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../../test/utils';
import {
  useGetOrderQuery,
  useGetWalletQuery,
  useListOrdersQuery,
  useListWalletsQuery,
  useRefundOrderMutation,
  useReviewOrderMutation,
} from '../api';
import WalletDetailPage from './WalletDetailPage';
import WalletsPage from './WalletsPage';
import OrderDetailPage from './OrderDetailPage';
import OrdersPage from './OrdersPage';

vi.mock('../api', () => ({
  useListOrdersQuery: vi.fn(),
  useGetOrderQuery: vi.fn(),
  useReviewOrderMutation: vi.fn(),
  useRefundOrderMutation: vi.fn(),
  useListWalletsQuery: vi.fn(),
  useGetWalletQuery: vi.fn(),
}));
vi.mock('../../countries/hooks', () => ({
  useCountryOptions: () => ({
    isLoading: false,
    items: [
      { id: 'c-eg', code: 'EG', currencies: [{ currencyCode: 'EGP', minorUnitExponent: 2 }] },
      { id: 'c-lb', code: 'LB', currencies: [{ currencyCode: 'LBP', minorUnitExponent: 0 }] },
    ],
    options: [
      { value: 'c-eg', label: 'Egypt (EG)' },
      { value: 'c-lb', label: 'Lebanon (LB)' },
    ],
    byId: {},
  }),
}));

const state = authedState(['orders:read']);
const row = {
  id: 'o1',
  code: 'ORD-10001',
  status: 'READY_FOR_PICKUP',
  totalMinor: '125000',
  currencyCode: 'EGP',
  customerEmail: 'buyer@example.com',
  machineCode: 'EG-001',
  productName: 'Power bank',
  createdAt: '2026-11-27T10:00:00Z',
  paidAt: '2026-11-27T10:02:00Z',
};

describe('OrdersPage', () => {
  beforeEach(() => {
    useListOrdersQuery.mockReset();
    useListOrdersQuery.mockReturnValue({
      data: {
        items: [
          row,
          {
            ...row,
            id: 'o2',
            code: 'ORD-10002',
            status: 'PAYMENT_FAILED',
            totalMinor: '450000',
            currencyCode: 'LBP',
          },
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: vi.fn(),
    });
  });

  const renderPage = () =>
    renderWithProviders(
      <Routes>
        <Route path="/admin/orders" element={<OrdersPage />} />
        <Route path="/admin/orders/:id" element={<p>detail page</p>} />
      </Routes>,
      { preloadedState: state, route: '/admin/orders' },
    );

  it('lists orders with status, product, price in the right currency, customer and machine', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('ORD-10001');
    expect(rows[0]).toHaveTextContent('Ready for pickup');
    expect(rows[0]).toHaveTextContent('Power bank');
    expect(rows[0]).toHaveTextContent('EGP 1,250.00');
    expect(rows[0]).toHaveTextContent('buyer@example.com');
    expect(rows[0]).toHaveTextContent('EG-001');
    expect(rows[1]).toHaveTextContent('Payment failed');
    expect(rows[1]).toHaveTextContent('LBP 450,000');
  });

  it('filters by status and country and goes back to page 1', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'REVIEW_REQUIRED');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'c-lb');
    expect(useListOrdersQuery).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 20,
      status: 'REVIEW_REQUIRED',
      countryId: 'c-lb',
    });
  });

  it('searches by order code or email after a short pause', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByRole('searchbox'), 'ORD-10001');
    await vi.waitFor(() =>
      expect(useListOrdersQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'ORD-10001', page: 1 }),
      ),
    );
  });

  it('opens an order', async () => {
    renderPage();
    await userEvent.setup().click(screen.getAllByRole('row')[1]);
    expect(await screen.findByText('detail page')).toBeInTheDocument();
  });
});

describe('OrderDetailPage', () => {
  beforeEach(() => {
    useReviewOrderMutation.mockReturnValue([vi.fn(), { isLoading: false }]);
    useRefundOrderMutation.mockReturnValue([vi.fn(), { isLoading: false }]);
  });
  const detail = {
    id: 'o1',
    code: 'ORD-10001',
    status: 'REFUND_PENDING',
    fulfillmentType: 'PICKUP',
    totalMinor: '125000',
    currencyCode: 'EGP',
    holdExpiresAt: '2026-11-27T10:10:00Z',
    paidAt: null,
    createdAt: '2026-11-27T10:00:00Z',
    locale: 'ar',
    customer: { email: 'buyer@example.com', locale: 'ar' },
    machine: { code: 'EG-001', locationName: 'Heliopolis Grand', city: 'Cairo' },
    items: [
      {
        id: 'i1',
        productName: 'Power bank',
        sku: 'SKU-1',
        priceMinor: '125000',
        currencyCode: 'EGP',
        machineCode: 'EG-001',
        slotCode: 'B-07',
        holding: false,
        releasedAt: '2026-11-27T10:10:00Z',
        releaseReason: 'HOLD_EXPIRED',
      },
    ],
    payments: [
      {
        id: 'p1',
        provider: 'mock',
        providerRef: 'mock_abc',
        status: 'CAPTURED',
        amountMinor: '125000',
        currencyCode: 'EGP',
        capturedAt: '2026-11-27T10:12:00Z',
        createdAt: '2026-11-27T10:00:05Z',
      },
    ],
    events: [
      {
        id: 'e1',
        type: 'HOLD_CREATED',
        fromStatus: null,
        toStatus: 'HOLD_ACTIVE',
        data: null,
        createdAt: '2026-11-27T10:00:00Z',
      },
      {
        id: 'e2',
        type: 'LATE_PAYMENT',
        fromStatus: 'HOLD_EXPIRED',
        toStatus: 'REFUND_PENDING',
        data: { receivedMinor: '125000' },
        createdAt: '2026-11-27T10:12:00Z',
      },
    ],
  };

  const renderPage = (result) => {
    useGetOrderQuery.mockReturnValue(result);
    return renderWithProviders(
      <Routes>
        <Route path="/admin/orders/:id" element={<OrderDetailPage />} />
      </Routes>,
      { preloadedState: state, route: '/admin/orders/o1' },
    );
  };

  it('shows the order, its item, payments and the event timeline', () => {
    renderPage({ data: detail, isLoading: false, error: undefined, refetch: vi.fn() });
    expect(useGetOrderQuery).toHaveBeenCalledWith('o1');
    expect(screen.getByRole('heading', { name: 'ORD-10001' })).toBeInTheDocument();
    expect(screen.getAllByText('Refund pending').length).toBeGreaterThan(0);
    expect(screen.getByText('buyer@example.com')).toBeInTheDocument();

    const items = screen.getByRole('heading', { name: 'Items' }).closest('section');
    expect(items).toHaveTextContent('Power bank');
    expect(items).toHaveTextContent('EG-001 / B-07');
    expect(items).toHaveTextContent('Hold expired');

    const payments = screen.getByRole('heading', { name: 'Payments' }).closest('section');
    expect(payments).toHaveTextContent('mock_abc');
    expect(payments).toHaveTextContent('Captured');
    expect(payments).toHaveTextContent('EGP 1,250.00');

    const timeline = screen.getByRole('heading', { name: 'Timeline' }).closest('section');
    const events = within(timeline).getAllByRole('listitem');
    expect(events[0]).toHaveTextContent('Item reserved');
    expect(events[1]).toHaveTextContent('Payment arrived late');
    expect(events[1]).toHaveTextContent('Hold expired');
    expect(events[1]).toHaveTextContent('Refund pending');
    expect(events[1]).toHaveTextContent('receivedMinor');
  });

  it('shows an error with a way back (out of scope is 404)', () => {
    renderPage({
      data: undefined,
      isLoading: false,
      error: { status: 404, data: { error: { code: 'NOT_FOUND', message: 'Order not found' } } },
      refetch: vi.fn(),
    });
    expect(screen.getByRole('alert')).toHaveTextContent('This item was not found.');
    expect(screen.getByRole('link', { name: 'Back to orders' })).toHaveAttribute(
      'href',
      '/admin/orders',
    );
  });

  describe('release and review (Phase 6)', () => {
    const review = vi.fn();
    const inReview = {
      ...detail,
      status: 'REVIEW_REQUIRED',
      paidAt: '2026-11-27T10:02:00Z',
      commands: [
        {
          commandId: 'CMD-ABC',
          command: 'RELEASE',
          slotCode: 'B-07',
          outputChannel: 'OUT-07',
          status: 'UNKNOWN',
          lastEvent: 'COMMAND_RECEIVED',
          failureReason: 'TIMEOUT',
          createdAt: '2026-11-27T10:05:00Z',
          sentAt: '2026-11-27T10:05:00Z',
          receivedAt: '2026-11-27T10:05:01Z',
          completedAt: '2026-11-27T10:07:00Z',
        },
      ],
    };
    const renderWith = (permissions, data = inReview) => {
      useGetOrderQuery.mockReturnValue({
        data,
        isLoading: false,
        error: undefined,
        refetch: vi.fn(),
      });
      return renderWithProviders(
        <Routes>
          <Route path="/admin/orders/:id" element={<OrderDetailPage />} />
        </Routes>,
        { preloadedState: authedState(permissions), route: '/admin/orders/o1' },
      );
    };
    beforeEach(() => {
      review.mockReset();
      review.mockReturnValue({ unwrap: () => Promise.resolve({}) });
      useReviewOrderMutation.mockReturnValue([review, { isLoading: false }]);
    });

    it('shows the release commands', () => {
      renderWith(['orders:read']);
      const release = screen.getByRole('heading', { name: 'Box release' }).closest('section');
      expect(release).toHaveTextContent('CMD-ABC');
      expect(release).toHaveTextContent('B-07 / OUT-07');
      expect(release).toHaveTextContent('Unknown');
      expect(release).toHaveTextContent('TIMEOUT');
    });

    it('offers no decision without orders:review', () => {
      renderWith(['orders:read']);
      expect(
        screen.queryByRole('button', { name: 'Customer has the item' }),
      ).not.toBeInTheDocument();
    });

    it('records a decision with a note', async () => {
      const user = userEvent.setup();
      renderWith(['orders:read', 'orders:review']);
      await user.click(screen.getByRole('button', { name: 'Item is still in the box' }));
      const dialog = screen.getByRole('dialog');
      await user.type(within(dialog).getByRole('textbox'), 'checked the box, item inside');
      await user.click(within(dialog).getByRole('button', { name: 'Save decision' }));
      expect(review).toHaveBeenCalledWith({
        id: 'o1',
        outcome: 'READY_FOR_PICKUP',
        note: 'checked the box, item inside',
      });
    });

    it('a known failure can only go back to pickup; an unpaid review offers nothing', () => {
      const { unmount } = renderWith(['orders:read', 'orders:review'], {
        ...inReview,
        status: 'RELEASE_FAILED',
      });
      expect(screen.getByRole('button', { name: 'Item is still in the box' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Customer has the item' }),
      ).not.toBeInTheDocument();
      unmount();
      renderWith(['orders:read', 'orders:review'], { ...inReview, paidAt: null });
      expect(
        screen.queryByRole('heading', { name: 'Resolve the release' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('reservations and refunds (Phase 7)', () => {
    const refund = vi.fn();
    const waiting = {
      ...detail,
      status: 'REFUND_PENDING',
      paidAt: '2026-11-27T10:02:00Z',
      commands: [],
      reservation: {
        pickupAt: '2026-11-28T10:00:00Z',
        windowEndsAt: '2026-11-28T10:15:00Z',
        status: 'REFUND_PENDING',
      },
      refund: null,
    };
    const renderWith = (permissions, data) => {
      useGetOrderQuery.mockReturnValue({
        data,
        isLoading: false,
        error: undefined,
        refetch: vi.fn(),
      });
      return renderWithProviders(
        <Routes>
          <Route path="/admin/orders/:id" element={<OrderDetailPage />} />
        </Routes>,
        { preloadedState: authedState(permissions), route: '/admin/orders/o1' },
      );
    };
    beforeEach(() => {
      refund.mockReset();
      refund.mockReturnValue({ unwrap: () => Promise.resolve({}) });
      useRefundOrderMutation.mockReturnValue([refund, { isLoading: false }]);
    });

    it('shows the reservation and lets finance refund to the wallet with a note', async () => {
      const user = userEvent.setup();
      renderWith(['orders:read', 'orders:refund'], waiting);
      expect(screen.getByText('Reservation')).toBeInTheDocument();
      expect(screen.getByText(/Refund pending/, { selector: 'dd' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Refund to wallet' }));
      const dialog = screen.getByRole('dialog');
      await user.type(within(dialog).getByRole('textbox'), 'late payment, refund it');
      await user.click(within(dialog).getByRole('button', { name: 'Save decision' }));
      expect(refund).toHaveBeenCalledWith({ id: 'o1', note: 'late payment, refund it' });
    });

    it('hides the refund action without orders:refund, and shows a done refund', () => {
      const { unmount } = renderWith(['orders:read'], waiting);
      expect(screen.queryByRole('button', { name: 'Refund to wallet' })).not.toBeInTheDocument();
      unmount();
      renderWith(['orders:read', 'orders:refund'], {
        ...waiting,
        status: 'REFUNDED',
        refund: {
          amountMinor: '125000',
          currencyCode: 'EGP',
          method: 'WALLET',
          reason: 'RESERVATION_EXPIRED',
          createdAt: '2026-11-28T10:16:00Z',
        },
      });
      const section = screen.getByRole('heading', { name: 'Refund' }).closest('section');
      expect(section).toHaveTextContent('EGP 1,250.00');
      expect(section).toHaveTextContent('Wallet');
      expect(section).toHaveTextContent('Reservation expired');
      expect(screen.queryByRole('button', { name: 'Refund to wallet' })).not.toBeInTheDocument();
    });

    it('review can send an unknown outcome to refund', () => {
      renderWith(['orders:read', 'orders:review'], { ...waiting, status: 'REVIEW_REQUIRED' });
      expect(
        screen.getByRole('button', { name: 'Customer did not get it: refund' }),
      ).toBeInTheDocument();
    });
  });
});

describe('Wallets', () => {
  it('lists customer balances per currency', () => {
    useListWalletsQuery.mockReturnValue({
      data: {
        items: [
          {
            id: 'w1',
            customerEmail: 'a@b.test',
            currencyCode: 'EGP',
            balanceMinor: '22000',
            updatedAt: '2026-11-28T10:00:00Z',
          },
          {
            id: 'w2',
            customerEmail: 'c@d.test',
            currencyCode: 'LBP',
            balanceMinor: '450000',
            updatedAt: '2026-11-28T10:00:00Z',
          },
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      },
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    });
    renderWithProviders(<WalletsPage />, { preloadedState: state, route: '/admin/wallets' });
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('a@b.test');
    expect(rows[0]).toHaveTextContent('EGP 220.00');
    expect(rows[1]).toHaveTextContent('LBP 450,000');
  });

  it('shows the ledger with each order', () => {
    useGetWalletQuery.mockReturnValue({
      data: {
        id: 'w1',
        customerEmail: 'a@b.test',
        currencyCode: 'EGP',
        balanceMinor: '0',
        transactions: [
          {
            id: 't2',
            kind: 'PURCHASE_DEBIT',
            amountMinor: '-22000',
            balanceAfterMinor: '0',
            orderId: 'o2',
            orderCode: 'ORD-00002',
            note: null,
            createdAt: '2026-11-28T11:00:00Z',
          },
          {
            id: 't1',
            kind: 'REFUND_CREDIT',
            amountMinor: '22000',
            balanceAfterMinor: '22000',
            orderId: 'o1',
            orderCode: 'ORD-00001',
            note: null,
            createdAt: '2026-11-28T10:00:00Z',
          },
        ],
      },
      isLoading: false,
      refetch: vi.fn(),
    });
    renderWithProviders(
      <Routes>
        <Route path="/admin/wallets/:id" element={<WalletDetailPage />} />
      </Routes>,
      { preloadedState: state, route: '/admin/wallets/w1' },
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Purchase');
    expect(rows[0]).toHaveTextContent('EGP -220.00');
    expect(rows[1]).toHaveTextContent('Refund credit');
    expect(screen.getByRole('link', { name: 'ORD-00001' })).toHaveAttribute(
      'href',
      '/admin/orders/o1',
    );
  });
});
