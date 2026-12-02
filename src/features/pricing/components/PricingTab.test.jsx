import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authedState, renderWithProviders } from '../../../test/utils';
import {
  useApplyPricingMutation,
  useGetPricingQuery,
  usePreviewPricingImportMutation,
  usePreviewPricingMutation,
} from '../api';
import PricingTab from './PricingTab';

vi.mock('../api', () => ({
  useGetPricingQuery: vi.fn(),
  usePreviewPricingMutation: vi.fn(),
  usePreviewPricingImportMutation: vi.fn(),
  useApplyPricingMutation: vi.fn(),
}));
vi.mock('../../reports/api', () => ({ useExportCsvMutation: () => [vi.fn(), {}] }));
vi.mock('../../categories/hooks', () => ({ useCategoryOptions: () => ({ options: [] }) }));
vi.mock('../../countries/hooks', () => ({
  useMarkets: () => [
    { key: 'c-eg:EGP', countryId: 'c-eg', currencyCode: 'EGP', exponent: 2, label: 'Egypt · EGP' },
  ],
}));

const row = (id, price, cost, extra = {}) => ({
  variantId: id,
  sku: `SKU-${id}`,
  productCode: 'PRD-00001',
  productName: `Cable ${id}`,
  productStatus: 'ACTIVE',
  categoryName: 'Cables',
  priceMinor: price,
  costMinor: cost,
  marginMinor: price && cost ? String(BigInt(price) - BigInt(cost)) : null,
  marginBp: price && cost ? 4000 : null,
  belowCost: false,
  ...extra,
});

describe('PricingTab', () => {
  let preview;
  let apply;
  beforeEach(() => {
    useGetPricingQuery.mockReturnValue({
      data: {
        counts: { all: 2, priced: 1, belowCost: 0 },
        total: 2,
        page: 1,
        pageSize: 50,
        items: [row('a', '10000', '6000'), row('b', null, null)],
      },
      isLoading: false,
      isFetching: false,
    });
    preview = vi.fn().mockResolvedValue({
      data: {
        changes: [
          {
            variantId: 'a',
            sku: 'SKU-a',
            productName: 'Cable a',
            oldPriceMinor: '10000',
            oldCostMinor: '6000',
            newPriceMinor: '5000',
            newCostMinor: '6000',
            belowCost: true,
          },
        ],
        unchanged: 0,
        skipped: { NO_PRICE: 1 },
        belowCost: 1,
      },
    });
    apply = vi.fn().mockResolvedValue({ data: { updated: 1 } });
    usePreviewPricingMutation.mockReturnValue([preview, { isLoading: false }]);
    usePreviewPricingImportMutation.mockReturnValue([vi.fn(), { isLoading: false }]);
    useApplyPricingMutation.mockReturnValue([apply, { isLoading: false }]);
  });

  it('shows cost, price, margin and the unpriced rows', () => {
    renderWithProviders(<PricingTab />, {
      preloadedState: authedState(['pricebooks:read', 'pricebooks:write']),
    });
    expect(screen.getByText('1 of 2 priced · 0 below cost')).toBeInTheDocument();
    expect(screen.getByText('EGP 100.00')).toBeInTheDocument();
    expect(screen.getByText('EGP 40.00 · 40.0%')).toBeInTheDocument();
    expect(screen.getByText('No price')).toBeInTheDocument();
  });

  it('bulk change: preview, below-cost acknowledgement, then apply with the expected values', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PricingTab />, {
      preloadedState: authedState(['pricebooks:read', 'pricebooks:write']),
    });
    await user.click(screen.getByRole('checkbox', { name: 'SKU-a' }));
    await user.click(screen.getByRole('button', { name: 'Change selected (1)' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('How'), 'set');
    await user.type(within(dialog).getByLabelText(/Value/), '50');
    await user.click(within(dialog).getByRole('button', { name: 'Preview changes' }));
    expect(preview).toHaveBeenCalledWith(
      expect.objectContaining({
        countryId: 'c-eg',
        currencyCode: 'EGP',
        field: 'price',
        mode: 'set',
        value: '50',
        variantIds: ['a'],
      }),
    );
    expect(await screen.findByText('1 without a price (set a price first)')).toBeInTheDocument();
    const applyButton = screen.getByRole('button', { name: 'Apply 1 change(s)' });
    expect(applyButton).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /below cost/ }));
    await user.click(applyButton);
    expect(apply).toHaveBeenCalledWith({
      countryId: 'c-eg',
      currencyCode: 'EGP',
      source: 'bulk',
      acknowledgeBelowCost: true,
      changes: [
        {
          variantId: 'a',
          expectedPriceMinor: '10000',
          expectedCostMinor: '6000',
          newPriceMinor: '5000',
          newCostMinor: '6000',
        },
      ],
    });
  });

  it('read-only users see prices but no change buttons', () => {
    renderWithProviders(<PricingTab />, { preloadedState: authedState(['pricebooks:read']) });
    expect(screen.queryByRole('button', { name: /Change all filtered/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'SKU-a' })).not.toBeInTheDocument();
  });
});
