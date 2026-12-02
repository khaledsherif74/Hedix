import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { authedState, renderWithProviders } from '../../../test/utils';
import MachineDetailPage from './MachineDetailPage';

let current = null;
vi.mock('../api', () => {
  const mutation = () => [vi.fn(async () => ({ data: {} })), { isLoading: false, reset: vi.fn() }];
  const page = { data: { items: [], page: 1, pageSize: 20, total: 0 }, isLoading: false };
  return {
    useGetMachineQuery: () => ({
      data: current,
      isLoading: false,
      error: undefined,
      refetch: vi.fn(),
    }),
    useListMachineEventsQuery: () => page,
    useGetMappingHistoryQuery: () => page,
    useCreateMachineMutation: mutation,
    useUpdateMachineMutation: mutation,
    useSetMachineStatusMutation: mutation,
    useCommissionMachineMutation: mutation,
    useAddDeviceMutation: mutation,
    useUpdateDeviceMutation: mutation,
    useIssueDeviceSecretMutation: mutation,
    useAddSlotsMutation: mutation,
    useUpdateSlotMutation: mutation,
    useAddSensorMutation: mutation,
    useUpdateSensorMutation: mutation,
    useSetMappingMutation: mutation,
  };
});

const slot = (id, code, over = {}) => ({
  id,
  machineId: 'm1',
  code,
  publicCode: `PUB${code}`,
  status: 'AVAILABLE',
  rowIndex: null,
  colIndex: null,
  actuator: null,
  ...over,
});

const machine = (over = {}) => ({
  id: 'm1',
  code: 'EG-100',
  name: 'Mall machine',
  publicCode: 'ABCDEFGHJKLM',
  status: 'DRAFT',
  connectivity: 'UNKNOWN',
  notes: null,
  commissionedAt: null,
  lastHeartbeatAt: null,
  location: { id: 'l1', name: 'City Mall', code: 'MALL' },
  country: { id: 'c1', name: 'Egypt', code: 'EG' },
  summary: { slots: 2, available: 2, faulted: 0, disabled: 0, mapped: 1, unmapped: 1 },
  devices: [
    {
      id: 'd1',
      machineId: 'm1',
      code: 'CTRL-1',
      isActive: true,
      hasSecret: false,
      secretRotatedAt: null,
      lastSeenAt: null,
    },
  ],
  slots: [
    slot('s1', 'BOX-01', {
      rowIndex: 0,
      colIndex: 0,
      actuator: { deviceId: 'd1', deviceCode: 'CTRL-1', outputChannel: 'OUT-1' },
    }),
    slot('s2', 'BOX-02', { rowIndex: 0, colIndex: 1 }),
  ],
  sensors: [],
  ...over,
});

const serve = (data) => {
  current = data;
};

const renderPage = (permissions) =>
  renderWithProviders(
    <Routes>
      <Route path="/admin/machines/:id" element={<MachineDetailPage />} />
    </Routes>,
    { preloadedState: authedState(permissions), route: '/admin/machines/m1' },
  );

const FULL = ['machines:read', 'machines:write', 'machines:commission'];

beforeEach(() => {
  current = null;
});

describe('MachineDetailPage', () => {
  it('shows a draft machine with its setup checklist and unmapped slot', async () => {
    serve(machine());
    renderPage(FULL);
    expect(await screen.findByText('Mall machine', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('Setup checklist')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Commission machine' })).toBeDisabled();
    expect(screen.getAllByText('BOX-02').length).toBeGreaterThan(0);
  });

  it('walks the tabs: controllers offer secrets, slots show the grid, mapping is editable', async () => {
    const user = userEvent.setup();
    serve(machine());
    renderPage(FULL);
    await screen.findByText('Setup checklist');

    await user.click(screen.getByRole('tab', { name: 'Controllers' }));
    expect(screen.getByText('CTRL-1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /issue secret/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add controller/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Slots' }));
    expect(screen.getByRole('button', { name: /BOX-01 · Available/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add slots/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Mapping' }));
    const row = screen.getByLabelText('Output BOX-02');
    expect(row).toBeEnabled();
    expect(screen.getByLabelText('Output BOX-01')).toHaveValue('OUT-1');
    expect(screen.getByRole('button', { name: 'Save mapping' })).toBeDisabled();
    await user.type(row, 'out-2');
    expect(row).toHaveValue('OUT-2');
  });

  it('a read-only user sees the machine but no way to change it', async () => {
    const user = userEvent.setup();
    serve(machine());
    renderPage(['machines:read']);
    await screen.findByText('Setup checklist');
    expect(screen.queryByRole('button', { name: 'Commission machine' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retire' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Controllers' }));
    expect(screen.queryByRole('button', { name: /issue secret/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add controller/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Mapping' }));
    expect(screen.getByLabelText('Output BOX-02')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save mapping' })).not.toBeInTheDocument();
  });

  it('an active machine has its structure locked but can still go to maintenance or retire', async () => {
    const user = userEvent.setup();
    serve(
      machine({ status: 'ACTIVE', connectivity: 'ONLINE', commissionedAt: '2026-01-01T00:00:00Z' }),
    );
    renderPage(FULL);
    expect(await screen.findByText(/structure is locked/i)).toBeInTheDocument();
    expect(screen.queryByText('Setup checklist')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start maintenance' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retire' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Controllers' }));
    expect(screen.queryByRole('button', { name: /add controller/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /deactivate/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /issue secret/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Mapping' }));
    expect(screen.getByLabelText('Output BOX-02')).toBeDisabled();
  });

  it('a retired machine offers no actions at all', async () => {
    const user = userEvent.setup();
    serve(machine({ status: 'RETIRED' }));
    renderPage(FULL);
    expect(await screen.findByText(/can no longer be changed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retire' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start maintenance' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Controllers' }));
    expect(
      screen.queryByRole('button', { name: /issue secret|rotate secret/i }),
    ).not.toBeInTheDocument();
  });

  it('shows the slot contents tab only to people who may read refill data', async () => {
    serve(machine({ status: 'ACTIVE' }));
    const { unmount } = renderPage([...FULL, 'refill:read']);
    await screen.findByRole('button', { name: 'Retire' });
    expect(screen.getByRole('tab', { name: 'Slot contents' })).toBeInTheDocument();
    unmount();
    renderPage(FULL);
    await screen.findByRole('button', { name: 'Retire' });
    expect(screen.queryByRole('tab', { name: 'Slot contents' })).not.toBeInTheDocument();
  });

  it('asks for a reason before retiring', async () => {
    const user = userEvent.setup();
    serve(machine({ status: 'ACTIVE' }));
    renderPage(FULL);
    await screen.findByRole('button', { name: 'Retire' });
    await user.click(screen.getByRole('button', { name: 'Retire' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/cannot be undone/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Retire' }));
    expect(within(dialog).getByText('Enter a reason')).toBeInTheDocument();
  });
});
