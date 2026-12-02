import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import { pillSelectClass } from '../../../components/FormField';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useListMachinesQuery } from '../../machines/api';
import { useListRefillSessionsQuery } from '../api';
import { SESSION_STATUSES, SESSION_TONE } from '../refillRules';

const toIsoStart = (d) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const toIsoEnd = (d) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

export default function RefillSessionsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [machineId, setMachineId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const machines = useListMachinesQuery({ page: 1, pageSize: 100 });

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(status ? { status } : {}),
      ...(machineId ? { machineId } : {}),
      ...(from ? { from: toIsoStart(from) } : {}),
      ...(to ? { to: toIsoEnd(to) } : {}),
    }),
    [page, status, machineId, from, to],
  );
  const { data, error, isLoading, isFetching, refetch } = useListRefillSessionsQuery(params);
  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const columns = [
    {
      key: 'code',
      header: t('refill.columns.code'),
      render: (s) => <span className="ltr-text font-mono text-xs">{s.code}</span>,
    },
    {
      key: 'machine',
      header: t('refill.columns.machine'),
      render: (s) => (
        <span>
          <span className="ltr-text font-mono text-xs">{s.machine.code}</span> · {s.machine.name}
        </span>
      ),
    },
    {
      key: 'operator',
      header: t('refill.columns.operator'),
      render: (s) => (s.user ? s.user.fullName : ''),
    },
    {
      key: 'status',
      header: t('refill.columns.status'),
      render: (s) => (
        <StatusBadge tone={SESSION_TONE[s.status]}>{t(`refill.status.${s.status}`)}</StatusBadge>
      ),
    },
    {
      key: 'started',
      header: t('refill.columns.started'),
      render: (s) => formatDateTime(s.startedAt, i18n.language),
    },
    {
      key: 'placed',
      header: t('refill.columns.placed'),
      render: (s) => <span className="ltr-text">{s.placed}</span>,
    },
    {
      key: 'rejected',
      header: t('refill.columns.rejected'),
      render: (s) =>
        s.rejected > 0 ? (
          <StatusBadge tone="danger">{s.rejected}</StatusBadge>
        ) : (
          <span className="ltr-text">0</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t('refill.title')} subtitle={t('refill.subtitle')} />
      <div className="flex flex-wrap items-end gap-3">
        <select
          aria-label={t('refill.columns.status')}
          value={status}
          onChange={reset(setStatus)}
          className={pillSelectClass}
        >
          <option value="">{t('refill.filters.allStatuses')}</option>
          {SESSION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`refill.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('refill.columns.machine')}
          value={machineId}
          onChange={reset(setMachineId)}
          className={`${pillSelectClass} max-w-xs`}
        >
          <option value="">{t('refill.filters.allMachines')}</option>
          {(machines.data ? machines.data.items : []).map((m) => (
            <option key={m.id} value={m.id}>
              {m.code} · {m.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('refill.filters.from')}
          <input type="date" value={from} onChange={reset(setFrom)} className={pillSelectClass} />
        </label>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('refill.filters.to')}
          <input type="date" value={to} onChange={reset(setTo)} className={pillSelectClass} />
        </label>
      </div>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(s) => navigate(`/admin/refill/${s.id}`)}
        emptyTitle={t('refill.empty.title')}
        emptyHint={t('refill.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
    </div>
  );
}
