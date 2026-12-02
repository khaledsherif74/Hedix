import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { authedState, renderWithProviders } from '../../../test/utils';
import { useGetOverviewQuery } from '../api';
import { useGetAlertsQuery } from '../../reports/api';
import OverviewPage from './OverviewPage';

vi.mock('../api', () => ({ useGetOverviewQuery: vi.fn() }));
vi.mock('../../reports/api', () => ({ useGetAlertsQuery: vi.fn() }));
vi.mock('../../countries/hooks', () => ({
  useCountryOptions: () => ({
    items: [{ id: 'c-eg', currencies: [{ currencyCode: 'EGP', minorUnitExponent: 2 }] }],
  }),
}));

const sales = {
  last24h: [
    { currencyCode: 'EGP', orders: 3, grossMinor: '66000', refundedMinor: '0', netMinor: '66000' },
  ],
  prev24h: [{ currencyCode: 'EGP', orders: 1 }],
  ordersByDay: [{ day: '2026-11-30', currencyCode: 'EGP', orders: 3 }],
  topMachines: [
    { key: 'm1', label: 'EG-001 Lobby', currencyCode: 'EGP', orders: 3, grossMinor: '66000' },
  ],
  topProducts: [
    {
      key: 'SKU1',
      label: 'Power bank (SKU1)',
      currencyCode: 'EGP',
      orders: 2,
      grossMinor: '44000',
    },
  ],
};
const machines = {
  total: 2,
  online: 1,
  offline: 1,
  slots: 10,
  filled: 7,
  fleet: [
    {
      id: 'm1',
      code: 'EG-001',
      locationName: 'Lobby',
      connectivity: 'ONLINE',
      slots: 5,
      filled: 4,
    },
    {
      id: 'm2',
      code: 'EG-002',
      locationName: 'Pool',
      connectivity: 'OFFLINE',
      slots: 5,
      filled: 3,
    },
  ],
};
const answer = (data) =>
  useGetOverviewQuery.mockReturnValue({
    data,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  });

describe('OverviewPage', () => {
  it('an analyst (reports only) sees sales, the chart and the top lists, not the fleet', () => {
    answer({ generatedAt: '2026-12-01T09:00:00Z', sales });
    renderWithProviders(<OverviewPage />, { preloadedState: authedState(['reports:read']) });
    expect(screen.getByText('Sales · last 24 h · EGP')).toBeInTheDocument();
    expect(screen.getAllByText('EGP 660.00')).toHaveLength(2); // KPI tile and top machine
    expect(screen.getByText('3 orders · 1 the 24 h before')).toBeInTheDocument();
    expect(screen.getByText('Top machines · 30 days')).toBeInTheDocument();
    expect(screen.getByText('Power bank (SKU1)')).toBeInTheDocument();
    expect(screen.queryByText('Machine fleet')).not.toBeInTheDocument();
    expect(screen.queryByText('Operations center')).not.toBeInTheDocument();
    expect(useGetAlertsQuery).not.toHaveBeenCalled();
  });

  it('a machine role sees online count, slot fill, the fleet and the alerts', () => {
    answer({ generatedAt: '2026-12-01T09:00:00Z', machines });
    useGetAlertsQuery.mockReturnValue({
      data: { groups: [{ key: 'machinesOffline', severity: 'critical', count: 1 }] },
    });
    renderWithProviders(<OverviewPage />, { preloadedState: authedState(['machines:read']) });
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByText('70%')).toBeInTheDocument();
    expect(screen.getByText('EG-002')).toBeInTheDocument();
    expect(screen.getByText('Machines offline')).toBeInTheDocument();
    expect(screen.queryByText('Top machines · 30 days')).not.toBeInTheDocument();
  });

  it('a role with no dashboard data gets a plain message', () => {
    answer({ generatedAt: '2026-12-01T09:00:00Z' });
    renderWithProviders(<OverviewPage />, { preloadedState: authedState(['users:read']) });
    expect(screen.getByText('Nothing to show for your role yet.')).toBeInTheDocument();
  });
});
