import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { attributesLabel } from '../../products/productForm';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useGetUnitQuery } from '../api';
import StatusLabel from './StatusLabel';

export default function UnitDrawer({ unitId, onClose }) {
  const { t, i18n } = useTranslation();
  const { data: unit, error, isLoading, refetch } = useGetUnitQuery(unitId);
  const warehouses = useWarehouseOptions();
  const name = (id) => (id && warehouses.byId[id] ? warehouses.byId[id].name : '');

  return (
    <Drawer open title={unit ? unit.code : t('common.loading')} onClose={onClose}>
      {isLoading ? (
        <Splash />
      ) : error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : (
        <div className="space-y-6">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-subtle">{t('inventory.units.status')}</dt>
            <dd>
              <StatusLabel status={unit.status} />
            </dd>
            <dt className="text-subtle">{t('inventory.units.product')}</dt>
            <dd>
              {unit.variant.productName}{' '}
              <span className="text-subtle">{attributesLabel(unit.variant.attributes)}</span>
            </dd>
            <dt className="text-subtle">SKU</dt>
            <dd className="ltr-text font-mono text-xs">{unit.variant.sku}</dd>
            <dt className="text-subtle">{t('inventory.units.warehouse')}</dt>
            <dd>{unit.warehouse ? unit.warehouse.name : '-'}</dd>
            <dt className="text-subtle">{t('inventory.units.publicCode')}</dt>
            <dd className="ltr-text font-mono text-xs">{unit.publicCode}</dd>
            <dt className="text-subtle">{t('inventory.units.batch')}</dt>
            <dd className="ltr-text font-mono text-xs">{unit.batchRef || '-'}</dd>
            <dt className="text-subtle">{t('inventory.units.received')}</dt>
            <dd>{formatDateTime(unit.receivedAt, i18n.language)}</dd>
          </dl>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">{t('inventory.units.history')}</h3>
            <ol className="space-y-3 border-s border-line ps-4">
              {unit.movements.map((m) => (
                <li key={m.id} className="text-sm">
                  <p className="font-medium text-ink">{t(`inventory.types.${m.type}`)}</p>
                  <p className="text-xs text-subtle">
                    {formatDateTime(m.createdAt, i18n.language)}
                    {m.toWarehouseId
                      ? ` · ${name(m.fromWarehouseId) ? `${name(m.fromWarehouseId)} → ` : ''}${name(m.toWarehouseId)}`
                      : ''}
                  </p>
                  {m.reason && <p className="text-xs text-ink">{m.reason}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Drawer>
  );
}
