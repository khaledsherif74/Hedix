import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import { inputClass, pillSelectClass } from '../../../components/FormField';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useListMachineEventsQuery } from '../api';
import { EVENT_TYPES } from '../machineRules';
import Section from './Section';

const FAILURE = new Set(['RELEASE_FAILED', 'SENSOR_TIMEOUT', 'ACTUATOR_ERROR', 'MACHINE_OFFLINE']);
const GOOD = new Set(['RELEASE_CONFIRMED', 'MACHINE_ONLINE']);
const tone = (type) => (FAILURE.has(type) ? 'danger' : GOOD.has(type) ? 'success' : 'neutral');

export default function EventsPanel({ machine }) {
  const { t, i18n } = useTranslation();
  const [type, setType] = useState('');
  const [source, setSource] = useState('');
  const [commandId, setCommandId] = useState('');
  const [page, setPage] = useState(1);
  const params = useMemo(
    () => ({
      id: machine.id,
      page,
      pageSize: 20,
      ...(type ? { type } : {}),
      ...(source ? { source } : {}),
      ...(/^[A-Za-z0-9_-]{1,64}$/.test(commandId.trim()) ? { commandId: commandId.trim() } : {}),
    }),
    [machine.id, page, type, source, commandId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListMachineEventsQuery(params);

  const columns = [
    {
      key: 'at',
      header: t('machines.events.time'),
      render: (e) => formatDateTime(e.receivedAt, i18n.language),
    },
    {
      key: 'type',
      header: t('machines.events.type'),
      render: (e) => (
        <StatusBadge tone={tone(e.type)}>
          {t(`machines.events.types.${e.type}`, { defaultValue: e.type })}
        </StatusBadge>
      ),
    },
    {
      key: 'source',
      header: t('machines.events.source'),
      render: (e) => t(`machines.events.sources.${e.source}`),
    },
    {
      key: 'command',
      header: t('machines.events.command'),
      render: (e) => <span className="ltr-text font-mono text-xs">{e.commandId || ''}</span>,
    },
    {
      key: 'slot',
      header: t('machines.events.slot'),
      render: (e) => <span className="ltr-text font-mono text-xs">{e.slotCode || ''}</span>,
    },
    {
      key: 'payload',
      header: t('machines.events.details'),
      render: (e) =>
        e.payload ? (
          <code
            dir="ltr"
            className="block max-w-xs truncate text-xs text-subtle"
            title={JSON.stringify(e.payload)}
          >
            {JSON.stringify(e.payload)}
          </code>
        ) : (
          ''
        ),
    },
  ];

  return (
    <Section title={t('machines.events.title')}>
      <div className="flex flex-wrap gap-3">
        <select
          aria-label={t('machines.events.type')}
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('machines.events.allTypes')}</option>
          {EVENT_TYPES.map((e) => (
            <option key={e} value={e}>
              {t(`machines.events.types.${e}`, { defaultValue: e })}
            </option>
          ))}
        </select>
        <select
          aria-label={t('machines.events.source')}
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('machines.events.allSources')}</option>
          <option value="DEVICE">{t('machines.events.sources.DEVICE')}</option>
          <option value="SERVER">{t('machines.events.sources.SERVER')}</option>
        </select>
        <input
          aria-label={t('machines.events.command')}
          placeholder={t('machines.events.command')}
          dir="ltr"
          value={commandId}
          onChange={(e) => {
            setCommandId(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} w-48`}
        />
      </div>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('machines.events.empty')}
        emptyHint={t('machines.events.emptyHint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
    </Section>
  );
}
