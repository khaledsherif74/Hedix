import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { svgToDataUrl } from '../../../utils/svg';
import { useGetQrSheetQuery } from '../api';

export default function QrSheetPage() {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const batchRef = search.get('batchRef') || '';
  const ids = search.get('ids') || '';
  const params = useMemo(() => (batchRef ? { batchRef } : { ids }), [batchRef, ids]);
  const { data, error, isLoading, refetch } = useGetQrSheetQuery(params, {
    skip: !batchRef && !ids,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          to="/admin/inventory/units"
          className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
        >
          <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
          {t('inventory.qr.back')}
        </Link>
        {data && (
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            {t('inventory.qr.print')}
          </Button>
        )}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl print:hidden">
        {t('inventory.qr.title')}
      </h1>

      {!batchRef && !ids ? (
        <EmptyState title={t('inventory.qr.noFilter')} />
      ) : error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : isLoading ? (
        <Splash />
      ) : (
        <>
          <p className="text-sm text-subtle print:hidden">
            {t('inventory.qr.count', { count: data.count })} · {t('inventory.qr.help')}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 print:grid-cols-4 print:gap-2">
            {data.items.map((item) => (
              <li
                key={item.unitId}
                className="break-inside-avoid rounded border border-line bg-white p-2 text-center text-black"
              >
                <img src={svgToDataUrl(item.svg)} alt={item.code} className="mx-auto h-32 w-32" />
                <p className="ltr-text mt-1 font-mono text-xs font-semibold">{item.code}</p>
                <p className="ltr-text font-mono text-[10px]">{item.sku}</p>
                <p className="truncate text-[10px]">{item.productName}</p>
                <p className="ltr-text font-mono text-[9px] text-gray-600">{item.publicCode}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
