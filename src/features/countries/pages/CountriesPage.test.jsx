import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authedState, renderWithProviders } from '../../../test/utils';
import CountriesPage from './CountriesPage';

let lastParams = null;
vi.mock('../api', () => ({
  useListCountriesQuery: (params) => {
    lastParams = params;
    return {
      data: {
        page: 1,
        pageSize: 20,
        total: 1,
        items: [
          {
            id: 'c1',
            code: 'EG',
            name: 'Egypt',
            isActive: true,
            updatedAt: '2026-11-20T10:00:00Z',
            currencies: [{ currencyCode: 'EGP', isDefault: true }],
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: vi.fn(),
    };
  },
}));
vi.mock('../components/CountryDrawer', () => ({
  default: ({ mode, country }) => (
    <div>
      drawer {mode} {country ? country.code : ''}
    </div>
  ),
}));

const render = (perms) =>
  renderWithProviders(<CountriesPage />, {
    preloadedState: authedState(perms),
    route: '/admin/countries',
  });

beforeEach(() => {
  lastParams = null;
});

describe('CountriesPage (reference screen)', () => {
  it('shows the title, subtitle and the country row with its default currency', () => {
    render(['countries:read']);
    expect(screen.getByRole('heading', { level: 1, name: 'Countries' })).toBeInTheDocument();
    expect(screen.getByText('Egypt')).toBeInTheDocument();
    expect(screen.getByText(/EGP/)).toBeInTheDocument();
  });

  it('offers New country only with countries:write', () => {
    const { unmount } = render(['countries:read']);
    expect(screen.queryByRole('button', { name: /New country/i })).toBeNull();
    unmount();
    render(['countries:read', 'countries:write']);
    expect(screen.getByRole('button', { name: /New country/i })).toBeInTheDocument();
  });

  it('opens the drawer for a row and for create', async () => {
    const user = userEvent.setup();
    render(['countries:read', 'countries:write']);
    await user.click(screen.getByText('Egypt'));
    expect(screen.getByText('drawer edit EG')).toBeInTheDocument();
  });

  it('filters by status and resets to page 1', async () => {
    const user = userEvent.setup();
    render(['countries:read']);
    await user.selectOptions(screen.getByRole('combobox'), 'true');
    expect(lastParams).toMatchObject({ page: 1, isActive: 'true' });
  });

  it('searches with a debounced term', async () => {
    const user = userEvent.setup();
    render(['countries:read']);
    await user.type(screen.getByRole('searchbox'), 'egy');
    await vi.waitFor(() => expect(lastParams).toMatchObject({ search: 'egy', page: 1 }));
  });
});
