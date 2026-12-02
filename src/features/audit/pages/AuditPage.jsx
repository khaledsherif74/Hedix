import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import Drawer from '../../../components/Drawer';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import { inputClass, pillSelectClass } from '../../../components/FormField';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { useCountryOptions } from '../../countries/hooks';
import { useListAuditLogsQuery } from '../api';
import { ENTITY_TYPES, buildAuditParams, diffFields, prettyJson, shortId } from '../auditForm';

function Json({ label, value }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-subtle">{label}</p>
      <pre
        dir="ltr"
        className="max-h-72 overflow-auto rounded-md border border-line bg-canvas p-3 text-xs text-ink"
      >
        {prettyJson(value)}
      </pre>
    </div>
  );
}

function AuditDrawer({ entry, onClose }) {
  const { t, i18n } = useTranslation();
  const changes = diffFields(entry.before, entry.after);
  return (
    <Drawer open title={entry.action} onClose={onClose}>
      <div className="space-y-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-subtle">{t('audit.columns.time')}</dt>
          <dd>{formatDateTime(entry.createdAt, i18n.language)}</dd>
          <dt className="text-subtle">{t('audit.columns.actor')}</dt>
          <dd className="ltr-text font-mono text-xs">{entry.actorUserId || t('audit.system')}</dd>
          <dt className="text-subtle">{t('audit.columns.entity')}</dt>
          <dd className="ltr-text font-mono text-xs">
            {entry.entityType} {entry.entityId}
          </dd>
          <dt className="text-subtle">{t('audit.drawer.ip')}</dt>
          <dd className="ltr-text font-mono text-xs">{entry.ip || '-'}</dd>
          <dt className="text-subtle">{t('audit.drawer.requestId')}</dt>
          <dd className="ltr-text font-mono text-xs">{entry.requestId || '-'}</dd>
        </dl>
        {changes.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-subtle">
              {t('audit.drawer.changes')}
            </p>
            <ul className="space-y-1 text-sm">
              {changes.map((c) => (
                <li key={c.key} className="ltr-text font-mono text-xs">
                  <span className="text-subtle">{c.key}: </span>
                  <span className="text-danger">{JSON.stringify(c.before)}</span>
                  {' → '}
                  <span className="text-ok">{JSON.stringify(c.after)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Json label={t('audit.drawer.before')} value={entry.before} />
        <Json label={t('audit.drawer.after')} value={entry.after} />
      </div>
    </Drawer>
  );
}

export default function AuditPage() {
  const { t, i18n } = useTranslation();
  const countries = useCountryOptions();
  const [filters, setFilters] = useState({ entityType: '', countryId: '', from: '', to: '' });
  const [actionInput, setActionInput] = useState('');
  const action = useDebouncedValue(actionInput);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const params = useMemo(
    () => buildAuditParams({ page, ...filters, action }),
    [page, filters, action],
  );
  const { data, error, isLoading, isFetching, refetch } = useListAuditLogsQuery(params);
  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  const columns = [
    {
      key: 'createdAt',
      header: t('audit.columns.time'),
      render: (a) => (
        <span className="text-subtle">{formatDateTime(a.createdAt, i18n.language)}</span>
      ),
    },
    {
      key: 'actorUserId',
      header: t('audit.columns.actor'),
      render: (a) => (
        <span className="ltr-text font-mono text-xs">
          {a.actorUserId ? shortId(a.actorUserId) : t('audit.system')}
        </span>
      ),
    },
    {
      key: 'action',
      header: t('audit.columns.action'),
      render: (a) => <span className="ltr-text font-mono text-xs">{a.action}</span>,
    },
    {
      key: 'entity',
      header: t('audit.columns.entity'),
      render: (a) => (
        <span className="ltr-text font-mono text-xs">
          {a.entityType}
          {a.entityId ? ` ${shortId(a.entityId)}` : ''}
        </span>
      ),
    },
    {
      key: 'country',
      header: t('audit.columns.country'),
      render: (a) =>
        a.countryId && countries.byId[a.countryId] ? countries.byId[a.countryId].code : '',
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
      <div className="flex flex-wrap gap-3">
        <select
          aria-label={t('audit.filters.entityType')}
          value={filters.entityType}
          onChange={setFilter('entityType')}
          className={pillSelectClass}
        >
          <option value="">{t('audit.filters.allTypes')}</option>
          {ENTITY_TYPES.map((e) => (
            <option key={e} value={e}>
              {t(`audit.entityTypes.${e}`)}
            </option>
          ))}
        </select>
        <input
          aria-label={t('audit.filters.action')}
          placeholder={t('audit.filters.action')}
          dir="ltr"
          value={actionInput}
          onChange={(e) => {
            setActionInput(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} w-52`}
        />
        <select
          aria-label={t('audit.filters.country')}
          value={filters.countryId}
          onChange={setFilter('countryId')}
          className={pillSelectClass}
        >
          <option value="">{t('common.allCountries')}</option>
          {countries.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('audit.filters.from')}
          <input
            type="date"
            value={filters.from}
            onChange={setFilter('from')}
            className={pillSelectClass}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-subtle">
          {t('audit.filters.to')}
          <input
            type="date"
            value={filters.to}
            onChange={setFilter('to')}
            className={pillSelectClass}
          />
        </label>
      </div>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={setSelected}
        emptyTitle={t('audit.empty.title')}
        emptyHint={t('audit.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      {selected && <AuditDrawer entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
