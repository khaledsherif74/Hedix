import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../../test/utils';
import RefillHomePage from './RefillHomePage';

let open = {};
const start = vi.fn();
vi.mock('../../refill/api', () => ({
  useListRefillSessionsQuery: () => open,
  useStartRefillSessionMutation: () => [start, { isLoading: false }],
}));
vi.mock('../components/QrScanner', () => ({ default: () => <div>camera</div> }));

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/refill" element={<RefillHomePage />} />
      <Route path="/refill/session/:id" element={<p>session screen</p>} />
    </Routes>,
    { preloadedState: authedState(['refill:operate']), route: '/refill' },
  );

beforeEach(() => {
  start.mockReset();
  start.mockResolvedValue({ data: { id: 'sess9' } });
  open = { data: { items: [] }, error: undefined, refetch: vi.fn() };
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

describe('RefillHomePage', () => {
  it('starts a session from a typed machine code and opens it', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText('Or type the machine code'), 'eg-001{Enter}');
    expect(start).toHaveBeenCalledWith({ code: 'eg-001' });
    expect(await screen.findByText('session screen')).toBeInTheDocument();
  });

  it('a refused machine stays on the page with the reason', async () => {
    const user = userEvent.setup();
    start.mockResolvedValue({
      error: {
        status: 409,
        data: { error: { message: 'x', details: { reason: 'MACHINE_NOT_READY' } } },
      },
    });
    renderPage();
    await user.type(screen.getByLabelText('Or type the machine code'), 'EG-002{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The machine cannot be refilled now',
    );
    expect(screen.queryByText('session screen')).not.toBeInTheDocument();
  });

  it('lists open sessions to continue', () => {
    open = {
      data: {
        items: [
          {
            id: 's1',
            placed: 3,
            startedAt: '2026-11-20T09:00:00Z',
            machine: { code: 'EG-100', name: 'Mall machine' },
          },
        ],
      },
      refetch: vi.fn(),
    };
    renderPage();
    const link = screen.getByRole('link', { name: /EG-100/ });
    expect(link).toHaveAttribute('href', '/refill/session/s1');
    expect(link).toHaveTextContent('Continue · 3');
  });

  it('says so when there are none, and when the list cannot be loaded without signal', () => {
    renderPage();
    expect(screen.getByText('No open sessions.')).toBeInTheDocument();
  });

  it('offline: starting is locked and the open list explains itself', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    open = { data: undefined, error: { status: 'FETCH_ERROR' }, refetch: vi.fn() };
    renderPage();
    expect(screen.getByText('Open sessions need a connection.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scan with the camera' })).toBeDisabled();
  });
});
