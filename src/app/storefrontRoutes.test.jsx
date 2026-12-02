import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { createStore } from './store';
import { routes } from './router';

vi.mock('../features/storefront/storeApi', async () => {
  const actual = await vi.importActual('../features/storefront/storeApi');
  const ok = (data) => ({
    data,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  });
  const egypt = {
    code: 'EG',
    name: 'Egypt',
    currency: { code: 'EGP', exponent: 2 },
  };
  return {
    ...actual,
    useListStoreCountriesQuery: () => ok({ items: [egypt] }),
    useListStoreCategoriesQuery: () => ok({ items: [] }),
    useGetCatalogQuery: () => ok({ country: egypt, items: [], page: 1, pageSize: 24, total: 0 }),
    useListStoreMachinesQuery: () => ok({ country: egypt, items: [] }),
    useGetMachinePageQuery: () =>
      ok({
        machine: {
          code: 'EG-001',
          online: true,
          purchasable: true,
          locationName: 'Lobby',
          city: 'Cairo',
          partnerName: null,
        },
        country: egypt,
        items: [],
      }),
    useGetStoreProductQuery: () => ok(undefined),
    useGetOrderQuery: () => ok(undefined),
    useGetPickupQuery: () => ok(undefined),
  };
});

afterEach(() => vi.restoreAllMocks());

function open(path) {
  const fetchSpy = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response('{}', { status: 401 }));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { router, fetchSpy };
}

describe('storefront routes', () => {
  it('serves the store at / for anyone, without trying to restore an admin session', async () => {
    const { fetchSpy } = open('/');
    expect(
      await screen.findByRole('heading', {
        name: 'Handmade Murano glass, ready when you are',
      }),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('serves the machine page at /m/:code without a login', async () => {
    const { fetchSpy } = open('/m/EG-001');
    expect(await screen.findByRole('heading', { name: 'Lobby' })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('serves the machines list', async () => {
    open('/machines');
    expect(await screen.findByRole('heading', { name: 'Machines' })).toBeInTheDocument();
  });

  it('serves the order page without a login (the order token is the key)', async () => {
    const { fetchSpy } = open('/orders/ORD-10001');
    expect(
      await screen.findByText('Open your order from the link in your email.'),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('serves the mock payment page without a login', async () => {
    const { fetchSpy } = open('/pay/mock/mock_0123456789abcdef01234567');
    expect(await screen.findByRole('heading', { name: 'Test payment' })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('serves the OPEN BOX page without a login', async () => {
    const { fetchSpy } = open('/pickup');
    expect(await screen.findByText(/OPEN BOX button in your email/)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('protects the admin orders: no session sends you to sign in', async () => {
    open('/admin/orders');
    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('still protects the admin: no session sends you to sign in', async () => {
    open('/admin');
    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });
});
