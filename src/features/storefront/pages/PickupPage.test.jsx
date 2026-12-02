import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { renderWithProviders } from '../../../test/utils';
import { loadPickupToken, releaseStep, savePickupToken } from '../orderRules';
import { useGetPickupQuery, useOpenBoxMutation } from '../storeApi';
import PickupPage from './PickupPage';

vi.mock('../storeApi', async (importOriginal) => ({
  ...(await importOriginal()),
  useGetPickupQuery: vi.fn(),
  useOpenBoxMutation: vi.fn(),
}));

const TOKEN = 'hpt_secret_pickup_token_value';
const refetch = vi.fn();
const view = (over = {}) => ({
  code: 'ORD-10001',
  status: 'READY_FOR_PICKUP',
  machine: { code: 'EG-001', locationName: 'Heliopolis Grand', city: 'Cairo' },
  item: { productName: 'Power bank', boxCode: 'B-07' },
  canOpen: true,
  blocker: null,
  release: null,
  ...over,
});
const ok = (data) => ({ data, isLoading: false, isError: false, refetch });

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}
const renderPage = (route = '/pickup') =>
  renderWithProviders(
    <Routes>
      {['/pickup', '/pickup/:token'].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            <>
              <PickupPage />
              <Where />
            </>
          }
        />
      ))}
    </Routes>,
    { route },
  );

let open;
const respond = (fn) => {
  open = vi.fn(() => ({ unwrap: fn }));
  useOpenBoxMutation.mockReturnValue([open, { isLoading: false }]);
};

beforeEach(() => {
  sessionStorage.clear();
  refetch.mockReset();
  useGetPickupQuery.mockReset();
  useGetPickupQuery.mockReturnValue(ok(view()));
  respond(async () => view({ status: 'RELEASING' }));
});

describe('PickupPage (OPEN BOX)', () => {
  it('takes the token from the email link and removes it from the address bar', () => {
    renderPage(`/pickup/${TOKEN}`);
    expect(loadPickupToken()).toBe(TOKEN);
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/pickup$/);
    expect(useGetPickupQuery).toHaveBeenCalledWith(
      { token: TOKEN },
      expect.objectContaining({ skip: false }),
    );
  });

  it('asks for the email link when there is no token', () => {
    renderPage();
    expect(screen.getByText(/OPEN BOX button in your email/)).toBeInTheDocument();
  });

  it('shows the box and opens it when pressed', async () => {
    savePickupToken(TOKEN);
    renderPage();
    expect(screen.getByRole('heading', { name: 'Your item is ready' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your box' })).toHaveTextContent('B-07');
    await userEvent.setup().click(screen.getByRole('button', { name: 'OPEN BOX' }));
    expect(open).toHaveBeenCalledWith({ token: TOKEN });
    expect(refetch).toHaveBeenCalled();
  });

  it('explains why it cannot open now, with no OPEN BOX button', () => {
    savePickupToken(TOKEN);
    useGetPickupQuery.mockReturnValue(ok(view({ canOpen: false, blocker: 'MACHINE_UNAVAILABLE' })));
    renderPage();
    expect(screen.queryByRole('button', { name: 'OPEN BOX' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('not connected');
  });

  it('before the reservation window: says it is too early and shows the window', () => {
    savePickupToken(TOKEN);
    useGetPickupQuery.mockReturnValue(
      ok(
        view({
          canOpen: false,
          blocker: 'TOO_EARLY',
          machine: {
            code: 'EG-001',
            locationName: 'Heliopolis Grand',
            city: 'Cairo',
            timezone: 'Africa/Cairo',
          },
          reservation: {
            pickupAt: '2026-12-01T12:30:00Z',
            windowEndsAt: '2026-12-01T12:45:00Z',
            status: 'RESERVED',
          },
        }),
      ),
    );
    renderPage();
    expect(screen.getByRole('heading', { name: 'Your item is reserved' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('not your pickup time yet');
    expect(screen.getByText(/2:30\s?PM/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'OPEN BOX' })).not.toBeInTheDocument();
  });

  it('shows the reason when opening is refused', async () => {
    savePickupToken(TOKEN);
    respond(async () => {
      throw {
        status: 409,
        data: { error: { code: 'CONFLICT', message: 'x', details: { reason: 'SLOT_NOT_READY' } } },
      };
    });
    renderPage();
    await userEvent.setup().click(screen.getByRole('button', { name: 'OPEN BOX' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('out of service');
  });

  it('follows the release live and stops polling once done', () => {
    savePickupToken(TOKEN);
    useGetPickupQuery.mockReturnValue(
      ok(
        view({
          status: 'RELEASING',
          canOpen: false,
          blocker: 'NOT_READY',
          release: { status: 'RECEIVED', received: true, lockReleased: true },
        }),
      ),
    );
    const { unmount } = renderPage();
    expect(screen.getByRole('heading', { name: 'Opening your box…' })).toBeInTheDocument();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Box unlocked');
    expect(screen.queryByRole('button', { name: 'OPEN BOX' })).not.toBeInTheDocument();
    expect(useGetPickupQuery).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pollingInterval: 2000 }),
    );
    unmount();

    useGetPickupQuery.mockReturnValue(
      ok(view({ status: 'FULFILLED', canOpen: false, release: { status: 'CONFIRMED' } })),
    );
    renderPage();
    expect(screen.getByRole('heading', { name: 'Enjoy your item' })).toBeInTheDocument();
    expect(useGetPickupQuery).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ pollingInterval: 0 }),
    );
  });

  it.each([
    ['REVIEW_REQUIRED', 'do not press again'],
    ['RELEASE_FAILED', 'could not be opened'],
  ])('%s tells the customer what happens next', (status, text) => {
    savePickupToken(TOKEN);
    useGetPickupQuery.mockReturnValue(ok(view({ status, canOpen: false, blocker: 'NOT_READY' })));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.queryByRole('button', { name: 'OPEN BOX' })).not.toBeInTheDocument();
  });

  it('says an unknown or expired link is not valid', () => {
    savePickupToken(TOKEN);
    useGetPickupQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 404, data: { error: { code: 'NOT_FOUND', message: 'x' } } },
    });
    renderPage();
    expect(screen.getByText('This pickup link is not valid any more.')).toBeInTheDocument();
  });
});

describe('releaseStep', () => {
  it('counts only RELEASE_CONFIRMED as done', () => {
    expect(releaseStep(null)).toBe(-1);
    expect(releaseStep({ status: 'SENT' })).toBe(0);
    expect(releaseStep({ status: 'RECEIVED', received: true })).toBe(1);
    expect(releaseStep({ status: 'RECEIVED', received: true, lockReleased: true })).toBe(2);
    expect(releaseStep({ status: 'CONFIRMED' })).toBe(3);
  });
});
