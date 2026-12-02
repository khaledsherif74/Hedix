import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authedState, renderWithProviders } from '../../../test/utils';
import { useExportCsvMutation, useGetAlertsQuery, useGetSalesReportQuery } from '../api';
import OperationsPage from '../../operations/pages/OperationsPage';
import ReportsPage from './ReportsPage';

vi.mock('../api', () => ({
  useGetAlertsQuery: vi.fn(),
  useGetSalesReportQuery: vi.fn(),
  useExportCsvMutation: vi.fn(),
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

const order = {
  id: 'o1',
  code: 'ORD-10001',
  status: 'REVIEW_REQUIRED',
  totalMinor: '22000',
  currencyCode: 'EGP',
  machineCode: 'EG-001',
  customerEmail: 'buyer@example.com',
  paidAt: '2026-11-29T08:00:00Z',
  updatedAt: '2026-11-29T09:00:00Z',
  pickupAt: null,
  windowEndsAt: null,
};
const empty = (key, severity) => ({ key, severity, count: 0, items: [] });

describe('OperationsPage', () => {
  it('shows a count per alert and lists the open ones with links', () => {
    useGetAlertsQuery.mockReturnValue({
      data: {
        generatedAt: '2026-11-29T10:00:00Z',
        groups: [
          {
            key: 'machinesOffline',
            severity: 'critical',
            count: 1,
            items: [
              {
                id: 'm1',
                code: 'EG-009',
                name: 'Lobby',
                connectivity: 'OFFLINE',
                lastHeartbeatAt: null,
                locationName: 'Nile Hotel',
              },
            ],
          },
          empty('slotsFaulted', 'warning'),
          { key: 'reviewRequired', severity: 'critical', count: 25, items: [order] },
          empty('refundPending', 'warning'),
        ],
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<OperationsPage />, {
      preloadedState: authedState(['machines:read', 'orders:read']),
    });
    expect(useGetAlertsQuery).toHaveBeenCalledWith(undefined, { pollingInterval: 30000 });
    expect(screen.getByRole('heading', { name: 'Machines offline' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /EG-009/ })).toHaveAttribute(
      'href',
      '/admin/machines/m1',
    );
    expect(screen.getByText('Last heartbeat: never')).toBeInTheDocument();
    const review = screen.getByRole('link', { name: /ORD-10001/ });
    expect(review).toHaveAttribute('href', '/admin/orders/o1');
    expect(within(review).getByText('EGP 220.00', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Showing the oldest 1 of 25')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Refunds pending' })).toBeNull();
  });

  it('says all clear when nothing is open', () => {
    useGetAlertsQuery.mockReturnValue({
      data: { generatedAt: '2026-11-29T10:00:00Z', groups: [empty('machinesOffline', 'critical')] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    renderWithProviders(<OperationsPage />, { preloadedState: authedState(['machines:read']) });
    expect(screen.getByText(/All clear/)).toBeInTheDocument();
  });
});

describe('ReportsPage', () => {
  const exportCsv = vi.fn();
  beforeEach(() => {
    useGetSalesReportQuery.mockReset();
    exportCsv.mockReset();
    useExportCsvMutation.mockReturnValue([exportCsv, { isLoading: false }]);
    useGetSalesReportQuery.mockReturnValue({
      data: {
        summary: [
          {
            currencyCode: 'EGP',
            orders: 7,
            grossMinor: '154000',
            refunds: 1,
            refundedMinor: '22000',
            netMinor: '132000',
          },
          {
            currencyCode: 'LBP',
            orders: 1,
            grossMinor: '450000',
            refunds: 0,
            refundedMinor: '0',
            netMinor: '450000',
          },
        ],
        rows: [
          {
            key: '2026-11-29',
            label: '2026-11-29',
            currencyCode: 'EGP',
            orders: 7,
            grossMinor: '154000',
          },
          {
            key: '2026-11-29',
            label: '2026-11-29',
            currencyCode: 'LBP',
            orders: 1,
            grossMinor: '450000',
          },
        ],
      },
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('shows totals per currency, never summed together, and switches grouping', async () => {
    renderWithProviders(<ReportsPage />, { preloadedState: authedState(['reports:read']) });
    expect(screen.getByText('Sales (EGP)')).toBeInTheDocument();
    expect(screen.getByText('Sales (LBP)')).toBeInTheDocument();
    expect(screen.getAllByText(/1,320\.00|1320\.00/).length).toBeGreaterThan(0);
    const params = useGetSalesReportQuery.mock.calls.at(-1)[0];
    expect(params.groupBy).toBe('day');
    expect(new Date(params.to) > new Date(params.from)).toBe(true);
    await userEvent.click(screen.getByRole('tab', { name: 'Machine' }));
    expect(useGetSalesReportQuery.mock.calls.at(-1)[0].groupBy).toBe('machine');
    expect(screen.queryByRole('button', { name: 'Export CSV' })).toBeNull();
  });

  it('exports the same filters as CSV with reports:export', async () => {
    exportCsv.mockReturnValue({ unwrap: () => Promise.resolve('﻿day\r\n') });
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    renderWithProviders(<ReportsPage />, {
      preloadedState: authedState(['reports:read', 'reports:export']),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(exportCsv).toHaveBeenCalledWith({
      path: '/reports/sales.csv',
      params: useGetSalesReportQuery.mock.calls.at(-1)[0],
    });
    expect(URL.createObjectURL).toHaveBeenCalled();
  });
});
