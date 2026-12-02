import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { StoreContext } from '../storeContext';
import { useGetMachinePageQuery } from '../storeApi';
import MachinePage from './MachinePage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetMachinePageQuery: vi.fn(),
}));

const setCountry = vi.fn();
const egypt = {
  code: 'EG',
  name: 'Egypt',
  currency: { code: 'EGP', exponent: 2 },
};
const ctx = {
  country: 'TR',
  countryInfo: egypt,
  countries: [egypt],
  setCountry,
};
const page = (over = {}) => ({
  machine: {
    code: 'EG-001',
    online: true,
    purchasable: true,
    locationName: 'Heliopolis Grand',
    city: 'Cairo',
    partnerName: 'Grand Hospitality Group',
  },
  country: egypt,
  items: [
    {
      variantId: 'v1',
      productId: 'p1',
      code: 'PRD-00001',
      name: 'Power bank 10,000 mAh',
      attributes: { color: 'Black' },
      imageUrl: '/media/a.jpg',
      priceMinor: '125000',
      currencyCode: 'EGP',
      available: 3,
    },
    {
      variantId: 'v2',
      productId: 'p2',
      code: 'PRD-00002',
      name: 'Cable USB-C 1 m',
      attributes: {},
      imageUrl: null,
      priceMinor: '22000',
      currencyCode: 'EGP',
      available: 1,
    },
  ],
  ...over,
});
const ok = (data) => ({
  data,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

const renderPage = () =>
  renderWithProviders(
    <StoreContext.Provider value={ctx}>
      <Routes>
        <Route path="/m/:code" element={<MachinePage />} />
      </Routes>
    </StoreContext.Provider>,
    { route: '/m/EG-001' },
  );

beforeEach(() => {
  setCountry.mockReset();
  useGetMachinePageQuery.mockReturnValue(ok(page()));
});

describe('MachinePage (QR target)', () => {
  it('asks for this machine in the current language and keeps stock fresh', () => {
    renderPage();
    expect(useGetMachinePageQuery).toHaveBeenCalledWith(
      { code: 'EG-001', locale: 'en' },
      { pollingInterval: 30000 },
    );
  });

  it('shows the place, the machine state and only the products inside', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Heliopolis Grand' })).toBeInTheDocument();
    expect(screen.getByText('EG-001')).toBeInTheDocument();
    expect(screen.getByText('Cairo, Grand Hospitality Group')).toBeInTheDocument();
    expect(screen.getByText('Machine online')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Power bank 10,000 mAh');
    expect(items[0]).toHaveTextContent('Black');
    expect(items[0]).toHaveTextContent('EGP 1,250.00');
    expect(items[0]).toHaveTextContent('Available: 3');
    expect(items[1]).toHaveTextContent('EGP 220.00');
  });

  it('links to the whole store', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Explore all products and machines/ })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it("opens the store in this machine's country", () => {
    renderPage();
    expect(setCountry).toHaveBeenCalledWith('EG');
  });

  it('says so when the machine is offline, and dims the products', () => {
    useGetMachinePageQuery.mockReturnValue(
      ok(
        page({
          machine: { ...page().machine, online: false, purchasable: false },
        }),
      ),
    );
    renderPage();
    expect(screen.getByText('Machine offline')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('This machine is offline');
    expect(screen.getAllByRole('listitem')[0].className).toContain('opacity-70');
  });

  it('offers Buy for each available product, opening its checkout', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Buy Power bank 10,000 mAh' })).toHaveAttribute(
      'href',
      '/m/EG-001/buy/v1',
    );
    expect(screen.getAllByRole('link', { name: /^Buy / })).toHaveLength(2);
  });

  it('offers no Buy for a product with nothing left', () => {
    const p = page();
    p.items[1] = { ...p.items[1], available: 0 };
    useGetMachinePageQuery.mockReturnValue(ok(p));
    renderPage();
    expect(screen.getAllByRole('link', { name: /^Buy / })).toHaveLength(1);
  });

  it('offers no Buy when the machine cannot sell', () => {
    useGetMachinePageQuery.mockReturnValue(
      ok(page({ machine: { ...page().machine, online: false, purchasable: false } })),
    );
    renderPage();
    expect(screen.queryByRole('link', { name: /^Buy / })).not.toBeInTheDocument();
  });

  it('says so when purchases are paused on an online machine', () => {
    useGetMachinePageQuery.mockReturnValue(
      ok(page({ machine: { ...page().machine, purchasable: false } })),
    );
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('paused');
  });

  it('shows an empty machine', () => {
    useGetMachinePageQuery.mockReturnValue(ok(page({ items: [] })));
    renderPage();
    expect(screen.getByText('Nothing is available in this machine right now.')).toBeInTheDocument();
  });

  it('shows not found for an unknown machine, with a way out', () => {
    useGetMachinePageQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: {
        status: 404,
        data: { error: { code: 'NOT_FOUND', message: 'Machine not found' } },
      },
    });
    renderPage();
    expect(screen.getByText('We could not find this machine.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore all products and machines/ })).toHaveAttribute(
      'href',
      '/',
    );
    expect(setCountry).not.toHaveBeenCalled();
  });

  it('shows a retry on other errors', () => {
    useGetMachinePageQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 'FETCH_ERROR' },
      refetch: vi.fn(),
    });
    renderPage();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
