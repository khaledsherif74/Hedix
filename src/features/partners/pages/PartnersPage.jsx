import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { pillSelectClass } from '../../../components/FormField';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { useCountryOptions } from '../../countries/hooks';
import { useListPartnersQuery } from '../api';
import PartnerDrawer from '../components/PartnerDrawer';

export default function PartnersPage() {
  const { t, i18n } = useTranslation();
  const canWrite = useCan('partners:write');
  const countries = useCountryOptions();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [isActive, setIsActive] = useState('');
  const [countryId, setCountryId] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(null);

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(search ? { search } : {}),
      ...(isActive !== '' ? { isActive } : {}),
      ...(countryId ? { countryId } : {}),
    }),
    [page, search, isActive, countryId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListPartnersQuery(params);

  const columns = [
    {
      key: 'code',
      header: t('partners.columns.code'),
      render: (p) => <span className="ltr-text font-mono text-xs">{p.code}</span>,
    },
    { key: 'name', header: t('partners.columns.name') },
    {
      key: 'country',
      header: t('partners.columns.country'),
      render: (p) => (countries.byId[p.countryId] ? countries.byId[p.countryId].name : ''),
    },
    {
      key: 'contact',
      header: t('partners.columns.contact'),
      render: (p) => <span className="text-subtle">{p.contactName || p.contactEmail || ''}</span>,
    },
    {
      key: 'isActive',
      header: t('partners.columns.status'),
      render: (p) => (
        <StatusBadge tone={p.isActive ? 'success' : 'neutral'}>
          {p.isActive ? t('common.active') : t('common.inactive')}
        </StatusBadge>
      ),
    },
    {
      key: 'updatedAt',
      header: t('partners.columns.updated'),
      render: (p) => (
        <span className="text-subtle">{formatDateTime(p.updatedAt, i18n.language)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('partners.title')}
        subtitle={t('partners.subtitle')}
        action={
          <Can permission="partners:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('partners.new')}
            </Button>
          </Can>
        }
      />
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('partners.searchPlaceholder')}
        isActive={isActive}
        onIsActive={(v) => {
          setIsActive(v);
          setPage(1);
        }}
      >
        <select
          aria-label={t('partners.columns.country')}
          value={countryId}
          onChange={(e) => {
            setCountryId(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('common.allCountries')}</option>
          {countries.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(partner) => setDrawer({ mode: 'edit', partner })}
        emptyTitle={t('partners.empty.title')}
        emptyHint={t('partners.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      {drawer && (
        <PartnerDrawer
          key={drawer.partner ? drawer.partner.id : 'new'}
          mode={drawer.mode}
          partner={drawer.partner}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
