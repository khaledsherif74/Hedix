import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../../test/utils';
import { saveLastKnown } from '../lastKnown';
import RefillSessionPage from './RefillSessionPage';

let query = {};
const fns = {};
const mutation = (name) => () => [fns[name], { isLoading: false }];
vi.mock('../../refill/api', () => ({
  useGetRefillSessionQuery: () => query,
  useScanRefillUnitMutation: () => mutation('scanUnit')(),
  useScanRefillSlotMutation: () => mutation('scanSlot')(),
  useNextRefillSlotMutation: () => mutation('next')(),
  useConfirmRefillItemMutation: () => mutation('confirm')(),
  useCancelRefillItemMutation: () => mutation('cancel')(),
  useCloseRefillSessionMutation: () => mutation('close')(),
}));
vi.mock('../components/QrScanner', () => ({ default: () => <div>camera</div> }));

const slot = (id, code, state = 'EMPTY') => ({
  id,
  code,
  publicCode: `P${code}`,
  status: 'AVAILABLE',
  rowIndex: null,
  colIndex: null,
  state,
  unit: null,
});
const unit = { id: 'u1', code: 'UNIT-000007', productName: 'Black tee' };
const base = (over = {}) => ({
  id: 'sess1',
  code: 'RFL-000042',
  status: 'OPEN',
  machine: { id: 'm1', code: 'EG-100', name: 'Mall machine' },
  slots: [slot('s1', 'BOX-01', 'OCCUPIED'), slot('s2', 'BOX-02'), slot('s3', 'BOX-03')],
  items: [],
  summary: {
    placed: 1,
    cancelled: 0,
    open: 0,
    scans: 3,
    rejected: 0,
    mismatches: 0,
    rejectedByReason: {},
  },
  ...over,
});
const item = (status, over = {}) => ({
  id: 'i1',
  status,
  unit,
  recommendedSlot: { id: 's2', code: 'BOX-02' },
  targetSlot: status === 'TARGETED' ? { id: 's2', code: 'BOX-02' } : null,
  ...over,
});

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/refill/session/:id" element={<RefillSessionPage />} />
    </Routes>,
    { preloadedState: authedState(['refill:operate']), route: '/refill/session/sess1' },
  );

const ok = (data = {}) => vi.fn().mockResolvedValue({ data });

beforeEach(() => {
  localStorage.clear();
  query = { data: base(), error: undefined, refetch: vi.fn() };
  for (const name of ['scanUnit', 'scanSlot', 'next', 'confirm', 'cancel', 'close'])
    fns[name] = ok();
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
});

describe('guided refill screen', () => {
  it('asks for the next unit and sends a typed code', async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole('heading', { name: 'Scan the next unit' })).toBeInTheDocument();
    expect(screen.getByText(/Loaded:/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Or type the code'), 'UNIT-000007{Enter}');
    expect(fns.scanUnit).toHaveBeenCalledWith({ id: 'sess1', code: 'UNIT-000007' });
  });

  it('shows how far the refill is as a progress bar', () => {
    renderPage();
    const bar = screen.getByRole('progressbar', { name: 'Progress of this refill' });
    expect(bar).toHaveAttribute('aria-valuenow', '33');
  });

  it('after a unit is scanned it shows the recommended slot in big letters and the ways forward', async () => {
    const user = userEvent.setup();
    query = { data: base({ items: [item('PENDING')] }), refetch: vi.fn() };
    renderPage();
    expect(screen.getByText('BOX-02', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText(/UNIT-000007/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Or type the code'), 'HEDIX:S:XYZ{Enter}');
    expect(fns.scanSlot).toHaveBeenCalledWith({ id: 'sess1', itemId: 'i1', code: 'HEDIX:S:XYZ' });
    await user.click(screen.getByRole('button', { name: /next slot/i }));
    expect(fns.next).toHaveBeenCalledWith({ id: 'sess1', itemId: 'i1' });
    await user.click(screen.getByRole('button', { name: 'Cancel this unit' }));
    expect(fns.cancel).toHaveBeenCalledWith({ id: 'sess1', itemId: 'i1' });
  });

  it('once the slot is scanned it asks only for the confirmation', async () => {
    const user = userEvent.setup();
    query = { data: base({ items: [item('TARGETED')] }), refetch: vi.fn() };
    renderPage();
    expect(screen.queryByLabelText('Or type the code')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Done: it is in the slot' }));
    expect(fns.confirm).toHaveBeenCalledWith({ id: 'sess1', itemId: 'i1' });
  });

  it('a double tap on Done sends one request', async () => {
    const user = userEvent.setup();
    query = { data: base({ items: [item('TARGETED')] }), refetch: vi.fn() };
    let release;
    fns.confirm = vi.fn(() => new Promise((r) => (release = r)));
    renderPage();
    const done = screen.getByRole('button', { name: 'Done: it is in the slot' });
    await user.click(done);
    await user.click(done);
    expect(fns.confirm).toHaveBeenCalledTimes(1);
    release({ data: {} });
  });

  it('a refusal is explained and a slot problem offers the next slot', async () => {
    const user = userEvent.setup();
    query = { data: base({ items: [item('PENDING')] }), refetch: vi.fn() };
    fns.scanSlot = vi.fn().mockResolvedValue({
      error: { status: 409, data: { error: { message: 'x', details: { reason: 'SLOT_WRONG' } } } },
    });
    renderPage();
    await user.type(screen.getByLabelText('Or type the code'), 'HEDIX:S:WRONG{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Not the recommended slot');
    expect(screen.getByRole('button', { name: 'Use the next slot' })).toBeInTheDocument();
  });

  it('a lost connection keeps the action to repeat: the same request is sent again', async () => {
    const user = userEvent.setup();
    query = { data: base({ items: [item('TARGETED')] }), refetch: vi.fn() };
    fns.confirm = vi
      .fn()
      .mockResolvedValueOnce({ error: { status: 'FETCH_ERROR' } })
      .mockResolvedValueOnce({ data: {} });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Done: it is in the slot' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(fns.confirm).toHaveBeenCalledTimes(2);
    expect(fns.confirm).toHaveBeenNthCalledWith(2, { id: 'sess1', itemId: 'i1' });
  });

  it('finishing asks first, then closes the session', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Finish refill' }));
    expect(
      screen.getByText('Units you scanned but did not place are cancelled.'),
    ).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Finish refill' });
    await user.click(buttons[buttons.length - 1]);
    expect(fns.close).toHaveBeenCalledWith({ id: 'sess1' });
  });

  it('a closed session shows its summary and a way back', () => {
    query = { data: base({ status: 'CLOSED' }), refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('heading', { name: 'Refill finished' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start another' })).toHaveAttribute('href', '/refill');
    expect(screen.queryByRole('button', { name: 'Finish refill' })).not.toBeInTheDocument();
  });

  it('offline: scanning is locked and the person is told why', () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    query = { data: base({ items: [item('TARGETED')] }), refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('No connection');
    expect(screen.getByRole('button', { name: 'Done: it is in the slot' })).toBeDisabled();
  });

  it('with no answer from the server it shows the slots as last seen on this phone, read-only', () => {
    saveLastKnown('u1', base());
    query = { data: undefined, error: { status: 'FETCH_ERROR' }, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent(/slots as last seen on this phone/);
    expect(screen.getByRole('group', { name: /BOX-01 · Occupied/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('Or type the code')).not.toBeInTheDocument();
  });

  it('with no answer and nothing saved it shows an error with a retry', () => {
    query = { data: undefined, error: { status: 'FETCH_ERROR' }, refetch: vi.fn() };
    renderPage();
    expect(screen.queryByRole('group', { name: /BOX-01/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again|retry/i })).toBeInTheDocument();
  });
});
