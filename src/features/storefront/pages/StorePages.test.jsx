import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { StoreContext } from '../storeContext';
import { useGetStoreProductQuery, useListStoreMachinesQuery } from '../storeApi';
import MachinesPage from './MachinesPage';
import ProductPage from './ProductPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetStoreProductQuery: vi.fn(),
  useListStoreMachinesQuery: vi.fn(),
}));

const egypt = {
  code: 'EG',
  name: 'Egypt',
  currency: { code: 'EGP', exponent: 2 },
};
const ctx = {
  country: 'EG',
  countryInfo: egypt,
  countries: [egypt],
  setCountry: vi.fn(),
};
const ok = (data) => ({
  data,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

describe('MachinesPage', () => {
  const list = (items) => ok({ country: egypt, items });
  const renderPage = () =>
    renderWithProviders(
      <StoreContext.Provider value={ctx}>
        <Routes>
          <Route path="/machines" element={<MachinesPage />} />
        </Routes>
      </StoreContext.Provider>,
      { route: '/machines' },
    );

  beforeEach(() => useListStoreMachinesQuery.mockReset());

  it('lists machines with place, state and stock, linking to the machine page', () => {
    useListStoreMachinesQuery.mockReturnValue(
      list([
        {
          code: 'EG-001',
          online: true,
          locationName: 'Heliopolis Grand',
          city: 'Cairo',
          partnerName: 'Grand',
          available: 12,
        },
        {
          code: 'EG-003',
          online: false,
          locationName: 'Spa level',
          city: 'Cairo',
          partnerName: null,
          available: 0,
        },
      ]),
    );
    renderPage();
    expect(useListStoreMachinesQuery).toHaveBeenCalledWith({ country: 'EG' });
    const first = screen.getByRole('link', { name: /Heliopolis Grand/ });
    expect(first).toHaveAttribute('href', '/m/EG-001');
    expect(first).toHaveTextContent('Online');
    expect(first).toHaveTextContent('Items inside: 12');
    expect(screen.getByRole('link', { name: /Spa level/ })).toHaveTextContent('Offline');
  });

  it('shows an empty state for a country without machines', () => {
    useListStoreMachinesQuery.mockReturnValue(list([]));
    renderPage();
    expect(screen.getByText('There are no machines in Egypt yet.')).toBeInTheDocument();
  });
});

describe('ProductPage', () => {
  const detail = (over = {}) =>
    ok({
      country: egypt,
      product: {
        id: 'p1',
        code: 'PRD-00001',
        name: 'Power bank',
        description: 'Fast charging',
        brand: 'Volt',
        images: [
          { url: '/media/a.jpg', isPrimary: true },
          { url: '/media/b.jpg', isPrimary: false },
        ],
        variants: [
          {
            id: 'v1',
            attributes: { color: 'Black' },
            priceMinor: '125000',
            currencyCode: 'EGP',
            available: 4,
          },
          {
            id: 'v2',
            attributes: { color: 'White' },
            priceMinor: '129000',
            currencyCode: 'EGP',
            available: 0,
          },
        ],
      },
      machines: [
        {
          code: 'EG-001',
          locationName: 'Heliopolis Grand',
          city: 'Cairo',
          variants: [{ variantId: 'v1', available: 4 }],
        },
      ],
      ...over,
    });
  const renderPage = () =>
    renderWithProviders(
      <StoreContext.Provider value={ctx}>
        <Routes>
          <Route path="/products/:id" element={<ProductPage />} />
        </Routes>
      </StoreContext.Provider>,
      { route: '/products/p1' },
    );

  beforeEach(() => useGetStoreProductQuery.mockReset());

  it('shows the product, each option with its price and stock, and where to find it', () => {
    useGetStoreProductQuery.mockReturnValue(detail());
    renderPage();
    expect(useGetStoreProductQuery).toHaveBeenCalledWith({
      id: 'p1',
      country: 'EG',
      locale: 'en',
    });
    expect(screen.getByRole('heading', { name: 'Power bank' })).toBeInTheDocument();
    expect(screen.getByText('Fast charging')).toBeInTheDocument();
    const options = screen.getAllByRole('listitem').filter((li) => li.textContent.includes('EGP'));
    expect(options[0]).toHaveTextContent('Black');
    expect(options[0]).toHaveTextContent('EGP 1,250.00');
    expect(options[0]).toHaveTextContent('Available: 4');
    expect(options[1]).toHaveTextContent('Not available right now');
    expect(screen.getByRole('link', { name: /Heliopolis Grand/ })).toHaveAttribute(
      'href',
      '/m/EG-001',
    );
  });

  it('switches the big picture from the thumbnails', async () => {
    useGetStoreProductQuery.mockReturnValue(detail());
    renderPage();
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('src', '/media/a.jpg');
    await userEvent.click(screen.getByRole('button', { name: 'Power bank 2' }));
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('src', '/media/b.jpg');
  });

  it('says when it is in no machine', () => {
    useGetStoreProductQuery.mockReturnValue(detail({ machines: [] }));
    renderPage();
    expect(screen.getByText('It is not in any machine right now.')).toBeInTheDocument();
  });

  it('explains when the product is not sold in this country', () => {
    useGetStoreProductQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: {
        status: 404,
        data: { error: { code: 'NOT_FOUND', message: 'x' } },
      },
    });
    renderPage();
    expect(screen.getByText('This product is not sold in Egypt.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the store' })).toHaveAttribute('href', '/');
  });
});
