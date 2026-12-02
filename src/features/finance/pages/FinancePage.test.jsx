import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { authedState, renderWithProviders } from '../../../test/utils';
import FinancePage from './FinancePage';

const line = (month, over = {}) => ({
  month,
  orders: 10,
  grossSales: '220000',
  discounts: '20000',
  sales: '200000',
  refunds: '10000',
  netSales: '190000',
  cogs: '100000',
  fees: '6000',
  grossProfit: '84000',
  opex: '50000',
  netProfit: '34000',
  marginBp: 1789,
  profitPerOrder: '8400',
  breakEvenOrders: 6,
  expensesByCategory: { RENT: '30000', STAFF: '20000' },
  notices: { itemsWithoutCost: 2, estimatedFees: 0 },
  ...over,
});
const dashboard = {
  month: '2026-12',
  locked: false,
  current: line('2026-12'),
  previous: line('2026-11', {
    netSales: '100000',
    notices: { itemsWithoutCost: 0, estimatedFees: 0 },
  }),
  trend: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map((m) => ({
    month: m,
    netSales: '100000',
    netProfit: '-5000',
  })),
  balances: {
    walletLiability: { amountMinor: '12600', holders: 3 },
    refundsPending: { amountMinor: '0', count: 0 },
    stockAtCost: { units: 40, valueMinor: '480000', unitsWithoutCost: 0 },
  },
};

vi.mock('../api', () => ({
  useGetFinanceDashboardQuery: () => ({ data: dashboard, isLoading: false }),
  useGetPnlQuery: () => ({}),
  useGetCashflowQuery: () => ({}),
  useGetBalancesQuery: () => ({}),
  useListFeesQuery: () => ({}),
  useListLocksQuery: () => ({ data: [] }),
  useLockMonthMutation: () => [vi.fn(), {}],
  useUnlockMonthMutation: () => [vi.fn()],
  useSetFeeMutation: () => [vi.fn(), {}],
  useListExpensesQuery: () => ({}),
  useCreateExpenseMutation: () => [vi.fn(), {}],
  useUpdateExpenseMutation: () => [vi.fn(), {}],
}));
vi.mock('../../countries/hooks', () => ({
  useMarkets: () => [
    { key: 'eg:EGP', countryId: 'eg', currencyCode: 'EGP', exponent: 2, label: 'Egypt · EGP' },
  ],
}));

describe('FinancePage dashboard', () => {
  it('shows the month figures, the change vs last month, notices and balances', () => {
    renderWithProviders(<FinancePage />, { preloadedState: authedState(['finance:read']) });
    expect(screen.getByText('EGP 1,900.00')).toBeInTheDocument(); // net sales
    expect(screen.getByText('+90.0% vs previous month')).toBeInTheDocument();
    expect(screen.getByText('EGP 340.00')).toBeInTheDocument(); // net profit
    expect(screen.getByText('Net margin 17.9%')).toBeInTheDocument();
    expect(screen.getByText('Break-even reached')).toBeInTheDocument(); // 10 orders >= 6
    expect(screen.getByText(/2 sold item\(s\) have no cost recorded/)).toBeInTheDocument();
    expect(screen.getByText('EGP 126.00')).toBeInTheDocument(); // wallet credit owed
    expect(screen.getByRole('tab', { name: 'Profit & loss' })).toBeInTheDocument();
  });
});
