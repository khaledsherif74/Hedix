import { useTranslation } from 'react-i18next';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { errorMessage, getApiError } from '../../../utils/apiError';
import MachineCard from '../components/MachineCard';
import { useListStoreMachinesQuery } from '../storeApi';
import { useStore } from '../storeContext';

export default function MachinesPage() {
  const { t } = useTranslation();
  const { country, countryInfo } = useStore();
  const query = useListStoreMachinesQuery({ country });
  const items = query.data ? query.data.items : [];

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
          {t('store.machines.title')}
        </h1>
        <p className="text-sm text-subtle">
          {t('store.machines.subtitle', { country: countryInfo.name })}
        </p>
      </section>
      {query.isError ? (
        <ErrorState
          message={errorMessage(t, getApiError(query.error)) || t('store.loadError')}
          onRetry={query.refetch}
        />
      ) : query.isLoading ? (
        <Splash />
      ) : items.length === 0 ? (
        <EmptyState title={t('store.machines.empty', { country: countryInfo.name })} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((m) => (
            <li key={m.code}>
              <MachineCard machine={m} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
