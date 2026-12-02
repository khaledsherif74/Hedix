import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../test/utils';
import StoreLayout from './StoreLayout';
import { useStore } from './storeContext';
import { useListStoreCountriesQuery } from './storeApi';

vi.mock('./storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useListStoreCountriesQuery: vi.fn(),
}));

const countries = [
  { code: 'EG', name: 'Egypt', currency: { code: 'EGP', exponent: 2 } },
  { code: 'TR', name: 'Türkiye', currency: { code: 'TRY', exponent: 2 } },
];
const ok = (data) => ({
  data,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

function Child() {
  const { country, countryInfo, setCountry } = useStore();
  return (
    <>
      <p>
        page {country} {countryInfo.currency.code}
      </p>
      <button type="button" onClick={() => setCountry('TR')}>
        pick TR
      </button>
    </>
  );
}

const renderAt = (route = '/') =>
  renderWithProviders(
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<Child />} />
        <Route path="/machines" element={<Child />} />
        <Route path="/m/:code" element={<Child />} />
      </Route>
    </Routes>,
    { route },
  );

beforeEach(() => {
  localStorage.clear();
  useListStoreCountriesQuery.mockReturnValue(ok({ items: countries }));
});

describe('StoreLayout', () => {
  it('shows the brand, the sections and the profile (language and country live there)', () => {
    renderAt();
    expect(screen.getByRole('link', { name: 'Hedix' })).toHaveAttribute('href', '/');
    const top = screen.getByRole('navigation', { name: 'Store sections' });
    expect(within(top).getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/');
    expect(within(top).getByRole('link', { name: 'Machines' })).toHaveAttribute(
      'href',
      '/machines',
    );
    const tabs = screen.getByRole('navigation', { name: 'Store tabs' });
    expect(within(tabs).getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/account');
    expect(screen.queryByRole('combobox', { name: 'Country' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Language' })).not.toBeInTheDocument();
    expect(screen.getByText('page EG EGP')).toBeInTheDocument();
  });

  it('remembers the chosen country and passes it to the page', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'pick TR' }));
    expect(screen.getByText('page TR TRY')).toBeInTheDocument();
    expect(localStorage.getItem('hedix.country')).toBe('TR');
  });

  it('starts with the remembered country', () => {
    localStorage.setItem('hedix.country', 'TR');
    renderAt();
    expect(screen.getByText('page TR TRY')).toBeInTheDocument();
  });

  it('keeps the machine page focused: no section links', () => {
    renderAt('/m/EG-001');
    expect(screen.queryByRole('navigation', { name: 'Store sections' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Country' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Store tabs' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/account');
  });

  it('shows an error with a retry when countries cannot load', async () => {
    const refetch = vi.fn();
    useListStoreCountriesQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch,
    });
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });
});
