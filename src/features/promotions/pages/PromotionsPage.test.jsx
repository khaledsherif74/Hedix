import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { authedState, renderWithProviders } from '../../../test/utils';
import { useListPromotionsQuery } from '../api';
import PromotionsPage, { promotionState } from './PromotionsPage';

vi.mock('../api', () => ({
  useListPromotionsQuery: vi.fn(),
  useCreatePromotionMutation: () => [vi.fn(), { isLoading: false }],
  useUpdatePromotionMutation: () => [vi.fn(), { isLoading: false }],
}));
vi.mock('../../countries/hooks', () => ({
  useCountryOptions: () => ({
    items: [
      { id: 'c-eg', code: 'EG', currencies: [{ currencyCode: 'EGP', minorUnitExponent: 2 }] },
    ],
    options: [{ value: 'c-eg', label: 'Egypt (EG)' }],
    byId: { 'c-eg': { id: 'c-eg', code: 'EG', currencies: [] } },
  }),
}));

const base = {
  id: 'p1',
  name: 'Winter sale',
  kind: 'AUTOMATIC',
  code: null,
  countryId: 'c-eg',
  currencyCode: 'EGP',
  type: 'PERCENT',
  percent: 15,
  amountMinor: null,
  startsAt: null,
  endsAt: null,
  maxUses: null,
  oncePerCustomer: false,
  isActive: true,
  usedCount: 3,
  products: [{ id: 'x', name: 'Cable' }],
  machines: [],
};

describe('promotionState', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  it('off, scheduled, ended or live', () => {
    expect(promotionState({ ...base, isActive: false }, now)).toBe('off');
    expect(promotionState({ ...base, startsAt: '2026-12-11T00:00:00Z' }, now)).toBe('scheduled');
    expect(promotionState({ ...base, endsAt: '2026-12-10T12:00:00Z' }, now)).toBe('ended');
    expect(promotionState(base, now)).toBe('live');
  });
});

describe('PromotionsPage', () => {
  it('lists sales and codes; New only with promotions:write', () => {
    useListPromotionsQuery.mockReturnValue({
      data: {
        items: [
          base,
          {
            ...base,
            id: 'p2',
            name: 'Ten off',
            kind: 'CODE',
            code: 'TEN',
            type: 'FIXED',
            percent: null,
            amountMinor: '1000',
            maxUses: 50,
            products: [],
          },
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    });
    const { unmount } = renderWithProviders(<PromotionsPage />, {
      preloadedState: authedState(['pricebooks:read']),
    });
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.getByText('EGP 10.00')).toBeInTheDocument();
    expect(screen.getByText('TEN')).toBeInTheDocument();
    expect(screen.getByText('3 / 50')).toBeInTheDocument();
    expect(screen.getByText('1 products')).toBeInTheDocument();
    expect(screen.getByText('Everything')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New promotion' })).toBeNull();
    unmount();
    renderWithProviders(<PromotionsPage />, {
      preloadedState: authedState(['pricebooks:read', 'promotions:write']),
    });
    expect(screen.getByRole('button', { name: 'New promotion' })).toBeInTheDocument();
  });
});
