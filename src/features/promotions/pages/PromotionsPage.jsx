import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import { pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { usePermissions } from '../../../hooks/usePermission';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatPrice } from '../../../utils/money';
import { useCountryOptions } from '../../countries/hooks';
import { currencyExponent } from '../../orders/orderStatus';
import { useListPromotionsQuery } from '../api';
import PromotionDrawer from '../components/PromotionDrawer';

export function promotionState(p, now = new Date()) {
  if (!p.isActive) return 'off';
  if (p.startsAt && new Date(p.startsAt) > now) return 'scheduled';
  if (p.endsAt && new Date(p.endsAt) <= now) return 'ended';
  return 'live';
}
const STATE_TONE = { live: 'success', scheduled: 'warning', ended: 'neutral', off: 'neutral' };

export default function PromotionsPage() {
  const { t, i18n } = useTranslation();
  const perms = usePermissions();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(null);
  const q = useDebouncedValue(search.trim());
  const countries = useCountryOptions();
  const params = useMemo(
    () => ({ page, pageSize: 20, ...(q ? { q } : {}), ...(kind ? { kind } : {}) }),
    [page, q, kind],
  );
  const { data, error, isLoading, isFetching, refetch } = useListPromotionsQuery(params);
  const country = (id) => countries.byId[id];

  const value = (p) =>
    p.type === 'PERCENT'
      ? `${p.percent}%`
      : formatPrice(
          p.amountMinor,
          currencyExponent(countries.items, p.currencyCode),
          p.currencyCode,
        );

  const columns = [
    { key: 'name', header: t('promotions.columns.name'), render: (p) => p.name },
    {
      key: 'kind',
      header: t('promotions.columns.kind'),
      render: (p) =>
        p.kind === 'CODE' ? (
          <span className="ltr-text font-mono text-xs">{p.code}</span>
        ) : (
          t('promotions.kind.AUTOMATIC')
        ),
    },
    {
      key: 'value',
      header: t('promotions.columns.value'),
      render: (p) => <span className="ltr-text font-mono text-xs">{value(p)}</span>,
    },
    {
      key: 'country',
      header: t('promotions.columns.country'),
      render: (p) => (country(p.countryId) ? country(p.countryId).code : ''),
    },
    {
      key: 'applies',
      header: t('promotions.columns.appliesTo'),
      render: (p) =>
        [
          p.products.length ? t('promotions.products', { count: p.products.length }) : null,
          p.machines.length ? t('promotions.machines', { count: p.machines.length }) : null,
        ]
          .filter(Boolean)
          .join(' · ') || t('promotions.everything'),
    },
    {
      key: 'dates',
      header: t('promotions.columns.dates'),
      render: (p) =>
        `${p.startsAt ? formatDateTime(p.startsAt, i18n.language) : '…'} – ${
          p.endsAt ? formatDateTime(p.endsAt, i18n.language) : '…'
        }`,
    },
    {
      key: 'used',
      header: t('promotions.columns.used'),
      render: (p) => (p.maxUses ? `${p.usedCount} / ${p.maxUses}` : p.usedCount),
    },
    {
      key: 'state',
      header: t('promotions.columns.state'),
      render: (p) => {
        const s = promotionState(p);
        return <StatusBadge tone={STATE_TONE[s]}>{t(`promotions.state.${s}`)}</StatusBadge>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('promotions.title')}
        subtitle={t('promotions.subtitle')}
        action={
          <Can permission="promotions:write">
            <Button onClick={() => setDrawer('new')}>{t('promotions.new')}</Button>
          </Can>
        }
      />
      <ListToolbar
        search={search}
        onSearch={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder={t('promotions.searchPlaceholder')}
      >
        <select
          aria-label={t('promotions.columns.kind')}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setPage(1);
          }}
          className={pillSelectClass}
        >
          <option value="">{t('promotions.allKinds')}</option>
          <option value="AUTOMATIC">{t('promotions.kind.AUTOMATIC')}</option>
          <option value="CODE">{t('promotions.kind.CODE')}</option>
        </select>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={perms.has('promotions:write') ? (p) => setDrawer(p) : undefined}
        emptyTitle={t('promotions.empty.title')}
        emptyHint={t('promotions.empty.hint')}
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
        <PromotionDrawer
          promotion={drawer === 'new' ? null : drawer}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
