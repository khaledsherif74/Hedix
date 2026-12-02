import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../../test/utils';
import RefillSessionDetailPage from './RefillSessionDetailPage';

let session = null;
vi.mock('../api', () => ({
  useGetRefillSessionQuery: () => ({
    data: session,
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
}));

const base = () => ({
  id: 'sess1',
  code: 'RFL-000042',
  status: 'CLOSED',
  startedAt: '2026-11-20T09:00:00Z',
  closedAt: '2026-11-20T09:30:00Z',
  closeNote: 'done',
  machine: { id: 'm1', code: 'EG-100', name: 'Mall machine' },
  user: { id: 'u1', fullName: 'Sara Refill' },
  slots: [
    {
      id: 's1',
      code: 'BOX-01',
      publicCode: 'P1',
      status: 'AVAILABLE',
      rowIndex: null,
      colIndex: null,
      state: 'OCCUPIED',
      unit: { code: 'UNIT-000001', productName: 'Tee' },
    },
    {
      id: 's2',
      code: 'BOX-02',
      publicCode: 'P2',
      status: 'AVAILABLE',
      rowIndex: null,
      colIndex: null,
      state: 'EMPTY',
      unit: null,
    },
  ],
  items: [
    {
      id: 'i1',
      status: 'PLACED',
      unit: { code: 'UNIT-000001', productName: 'Tee' },
      recommendedSlot: { code: 'BOX-01' },
      targetSlot: { code: 'BOX-01' },
      createdAt: '2026-11-20T09:01:00Z',
      placedAt: '2026-11-20T09:02:00Z',
    },
  ],
  scans: [
    {
      id: 'x1',
      kind: 'SLOT',
      rawCode: 'HEDIX:S:WRONG',
      result: 'REJECTED',
      reasonCode: 'SLOT_WRONG',
      message: 'Scan the recommended slot',
      unitCode: 'UNIT-000001',
      slotCode: null,
      createdAt: '2026-11-20T09:01:30Z',
    },
    {
      id: 'x2',
      kind: 'UNIT',
      rawCode: 'HEDIX:U:ABC',
      result: 'ACCEPTED',
      reasonCode: null,
      message: null,
      unitCode: 'UNIT-000001',
      slotCode: null,
      createdAt: '2026-11-20T09:01:00Z',
    },
  ],
  summary: {
    placed: 1,
    cancelled: 0,
    open: 0,
    scans: 2,
    rejected: 1,
    mismatches: 1,
    rejectedByReason: { SLOT_WRONG: 1 },
  },
});

const renderPage = () =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/refill/:id" element={<RefillSessionDetailPage />} />
    </Routes>,
    { preloadedState: authedState(['refill:read']), route: '/admin/refill/sess1' },
  );

beforeEach(() => {
  session = base();
});

describe('RefillSessionDetailPage', () => {
  it('shows who loaded what, with the summary numbers', () => {
    renderPage();
    expect(screen.getByText('RFL-000042')).toBeInTheDocument();
    expect(screen.getByText('Sara Refill')).toBeInTheDocument();
    expect(screen.getByText('Closed', { selector: 'span' })).toBeInTheDocument();
    const loaded = screen.getByText('Loaded', { selector: 'dt' }).parentElement;
    expect(within(loaded).getByText('1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /EG-100/ })).toHaveAttribute(
      'href',
      '/admin/machines/m1',
    );
  });

  it('lists why scans were refused and highlights the mismatch in the log', () => {
    renderPage();
    const reasons = screen.getAllByText('Not the recommended slot');
    expect(reasons.length).toBe(2);
    const logRow = screen.getAllByText('Not the recommended slot')[1];
    expect(logRow.className).toMatch(/text-danger/);
    expect(screen.getByText('Refused', { selector: 'span' })).toBeInTheDocument();
  });

  it('shows the slots as they are now', () => {
    renderPage();
    expect(
      screen.getByRole('group', { name: /BOX-01 · Occupied · UNIT-000001/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /BOX-02 · Empty/ })).toBeInTheDocument();
  });

  it('says so when nothing was refused', () => {
    session = {
      ...base(),
      scans: [],
      summary: { ...base().summary, rejected: 0, mismatches: 0, rejectedByReason: {} },
    };
    renderPage();
    expect(screen.getByText('Nothing was refused.')).toBeInTheDocument();
    expect(screen.getByText('No scans yet.')).toBeInTheDocument();
  });
});
