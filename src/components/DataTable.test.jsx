import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable';

const columns = [
  { key: 'name', header: 'Name' },
  { key: 'code', header: 'Code', render: (r) => <b>{r.code.toUpperCase()}</b> },
];
const rows = [
  { id: '1', name: 'Egypt', code: 'eg' },
  { id: '2', name: 'Lebanon', code: 'lb' },
];

describe('DataTable', () => {
  it('renders headers, rows and custom cells', () => {
    render(<DataTable columns={columns} rows={rows} />);
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByText('Egypt')).toBeInTheDocument();
    expect(screen.getByText('EG')).toBeInTheDocument();
  });

  it('shows the empty state when there are no rows', () => {
    render(<DataTable columns={columns} rows={[]} emptyTitle="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('shows an error with a retry button', async () => {
    const onRetry = vi.fn();
    render(<DataTable columns={columns} rows={[]} error="Boom" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Boom');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('shows a skeleton while loading the first page', () => {
    const { container } = render(<DataTable columns={columns} rows={[]} loading />);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('calls onRowClick on click and on Enter', async () => {
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} rows={rows} onRowClick={onRowClick} />);
    await userEvent.click(screen.getByText('Egypt'));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
    screen.getByText('Lebanon').closest('tr').focus();
    await userEvent.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenLastCalledWith(rows[1]);
  });
});
