import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { savePaymentOrder } from '../orderRules';
import { useMockPayMutation } from '../storeApi';
import MockPayPage from './MockPayPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useMockPayMutation: vi.fn(),
}));

const REF = 'mock_0123456789abcdef01234567';
let pay;
const respond = (fn) => {
  pay = vi.fn((args) => ({ unwrap: () => fn(args) }));
  useMockPayMutation.mockReturnValue([pay, { isLoading: false }]);
};

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/pay/mock/:providerRef" element={<MockPayPage />} />
      <Route path="/orders/:code" element={<p>order page</p>} />
    </Routes>,
    { route: `/pay/mock/${REF}` },
  );

beforeEach(() => {
  sessionStorage.clear();
  respond(async () => ({ status: 'processed', outcome: 'READY_FOR_PICKUP' }));
});

describe('MockPayPage', () => {
  it('says it is a test page', () => {
    renderPage();
    expect(screen.getByRole('note')).toHaveTextContent('No real money is charged');
  });

  it.each([
    ['Pay', 'success'],
    ['Make it fail', 'fail'],
  ])('%s sends %s and returns to the order', async (label, outcome) => {
    savePaymentOrder(REF, 'ORD-10001');
    renderPage();
    await userEvent.setup().click(screen.getByRole('button', { name: label }));
    expect(pay).toHaveBeenCalledWith({ providerRef: REF, outcome });
    expect(await screen.findByText('order page')).toBeInTheDocument();
  });

  it('confirms in place when this tab does not know the order', async () => {
    renderPage();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pay' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Open your order from the link');
  });

  it('says it is not available when the backend has no mock provider', async () => {
    respond(async () => {
      throw { status: 404, data: { error: { code: 'NOT_FOUND', message: 'Not found' } } };
    });
    renderPage();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pay' }));
    expect(await screen.findByText('This test payment page is not available.')).toBeInTheDocument();
  });
});
