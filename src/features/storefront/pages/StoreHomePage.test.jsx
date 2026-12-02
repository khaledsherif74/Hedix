import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { StoreContext } from '../storeContext';
import { useGetCatalogQuery, useListStoreCategoriesQuery } from '../storeApi';
import StoreHomePage from './StoreHomePage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetCatalogQuery: vi.fn(),
  useListStoreCategoriesQuery: vi.fn(),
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
const product = (over = {}) => ({
  id: 'p1',
  code: 'PRD-00001',
  name: 'Power bank',
  brand: 'Volt',
  imageUrl: null,
  fromMinor: '125000',
  currencyCode: 'EGP',
  available: 4,
  ...over,
});
const result = (items, over = {}) => ({
  data: { country: egypt, items, page: 1, pageSize: 24, total: items.length },
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
  ...over,
});

const renderPage = () =>
  renderWithProviders(
    <StoreContext.Provider value={ctx}>
      <Routes>
        <Route path="/" element={<StoreHomePage />} />
      </Routes>
    </StoreContext.Provider>,
  );

beforeEach(() => {
  useListStoreCategoriesQuery.mockReturnValue({
    data: { items: [{ id: 'c1', parentId: null, name: 'Charging' }] },
  });
  useGetCatalogQuery.mockReturnValue(result([product()]));
});

describe('StoreHomePage', () => {
  it('asks for the catalog of the chosen country in the current language', () => {
    renderPage();
    expect(useGetCatalogQuery).toHaveBeenLastCalledWith({
      country: 'EG',
      locale: 'en',
      q: undefined,
      categoryId: undefined,
      page: 1,
      pageSize: 24,
    });
  });

  it('shows each product with its price in the country currency and its availability', () => {
    renderPage();
    const card = screen.getByRole('link', { name: /Power bank/ });
    expect(card).toHaveAttribute('href', '/products/p1');
    expect(card).toHaveTextContent('EGP 1,250.00');
    expect(card).toHaveTextContent('Available: 4');
    expect(card).toHaveTextContent('Volt');
  });

  it('marks a product that is out of stock', () => {
    useGetCatalogQuery.mockReturnValue(result([product({ available: 0 })]));
    renderPage();
    expect(screen.getByText('Not available right now')).toBeInTheDocument();
  });

  it('filters by category', async () => {
    renderPage();
    const all = screen.getByRole('button', { name: 'All' });
    expect(all).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Charging' }));
    expect(useGetCatalogQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ categoryId: 'c1', page: 1 }),
    );
    expect(screen.getByRole('button', { name: 'Charging' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('searches after a short pause', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'cable');
    await vi.waitFor(() =>
      expect(useGetCatalogQuery).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'cable' })),
    );
  });

  it('shows an empty state', () => {
    useGetCatalogQuery.mockReturnValue(result([]));
    renderPage();
    expect(screen.getByText('No products match your search.')).toBeInTheDocument();
  });

  it('shows an error with a retry', async () => {
    const refetch = vi.fn();
    useGetCatalogQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 'FETCH_ERROR' },
      refetch,
    });
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });

  it('shows a loading state', () => {
    useGetCatalogQuery.mockReturnValue({ isLoading: true, isError: false });
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
