import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { svgToDataUrl } from '../../../utils/svg';
import { useGetMachineLabelsQuery } from '../api';

function Label({ code, caption, publicCode, svg }) {
  return (
    <li className="break-inside-avoid rounded border border-line bg-white p-2 text-center text-black">
      <img src={svgToDataUrl(svg)} alt={code} className="mx-auto h-32 w-32" />
      <p className="ltr-text mt-1 font-mono text-xs font-semibold">{code}</p>
      {caption && <p className="truncate text-[10px]">{caption}</p>}
      <p className="ltr-text font-mono text-[9px] text-gray-600">{publicCode}</p>
    </li>
  );
}

export default function MachineLabelsPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data, error, isLoading, refetch } = useGetMachineLabelsQuery(id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          to={`/admin/machines/${id}`}
          className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
        >
          <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
          {t('machines.labels.back')}
        </Link>
        {data && (
          <Button onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            {t('machines.labels.print')}
          </Button>
        )}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl print:hidden">
        {t('machines.labels.title')}
      </h1>
      {error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : isLoading || !data ? (
        <Splash />
      ) : (
        <>
          <p className="text-sm text-subtle print:hidden">
            {t('machines.labels.count', { count: data.slots.length })} · {t('machines.labels.help')}
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 print:grid-cols-4 print:gap-2">
            <Label
              code={data.machine.code}
              caption={t('machines.labels.machine')}
              publicCode={data.machine.publicCode}
              svg={data.machine.svg}
            />
            {data.slots.map((s) => (
              <Label
                key={s.id}
                code={s.code}
                caption={t('machines.labels.slot')}
                publicCode={s.publicCode}
                svg={s.svg}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
