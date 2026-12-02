import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

function Skeleton({ columns }) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-line/60 bg-surface shadow-card"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, row) => (
        <div key={row} className="flex gap-4 border-b border-line px-4 py-3 last:border-0">
          {Array.from({ length: columns }).map((__, col) => (
            <div key={col} className="h-4 flex-1 animate-pulse rounded bg-line" />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function DataTable({
  columns,
  rows,
  loading = false,
  error = '',
  onRetry,
  onRowClick,
  emptyTitle,
  emptyHint,
}) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading && (!rows || rows.length === 0)) return <Skeleton columns={columns.length} />;
  if (!rows || rows.length === 0) return <EmptyState title={emptyTitle} hint={emptyHint} />;

  return (
    <div
      className={`overflow-x-auto rounded-lg border border-line/60 bg-surface shadow-card ${loading ? 'opacity-60' : ''}`}
    >
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-subtle">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={`px-4 py-3 text-start font-semibold ${c.className || ''}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === 'Enter') onRowClick(row);
                    }
                  : undefined
              }
              tabIndex={onRowClick ? 0 : undefined}
              className={`border-b border-line/70 last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-surface-2 focus:bg-surface-2 focus:outline-none' : ''}`}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`px-4 py-3.5 align-middle text-ink ${c.className || ''}`}
                >
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
