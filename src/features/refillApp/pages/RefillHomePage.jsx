import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ErrorState from '../../../components/ErrorState';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useListRefillSessionsQuery, useStartRefillSessionMutation } from '../../refill/api';
import CodeEntry from '../components/CodeEntry';
import OutcomeBanner from '../components/OutcomeBanner';
import { isNetworkError } from '../staffRules';
import { useOnline } from '../useOnline';
import { useStaffAction } from '../useStaffAction';

export default function RefillHomePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const online = useOnline();
  const action = useStaffAction();
  const [start] = useStartRefillSessionMutation();
  const open = useListRefillSessionsQuery({ status: 'OPEN', page: 1, pageSize: 10 });

  const startWith = async (code) => {
    const data = await action.run(() => start({ code }));
    if (data && data.id) navigate(`/refill/session/${data.id}`);
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          {t('refillApp.home.title')}
        </h1>
        <p className="text-sm text-subtle">{t('refillApp.home.hint')}</p>
        {!online && (
          <p role="status" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
            {t('refillApp.session.offline')}
          </p>
        )}
        <OutcomeBanner
          outcome={action.outcome}
          onRetry={action.retry}
          onDismiss={action.dismiss}
          busy={action.busy}
        />
        <CodeEntry
          onSubmit={startWith}
          disabled={action.busy || !online}
          placeholder="EG-001"
          inputLabel={t('refillApp.home.type')}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-ink">{t('refillApp.home.open')}</h2>
        {open.error && isNetworkError(open.error) ? (
          <p className="text-sm text-subtle">{t('refillApp.home.openOffline')}</p>
        ) : open.error ? (
          <ErrorState message={errorMessage(t, getApiError(open.error))} onRetry={open.refetch} />
        ) : open.data && open.data.items.length === 0 ? (
          <p className="text-sm text-subtle">{t('refillApp.home.noOpen')}</p>
        ) : (
          <ul className="space-y-2">
            {(open.data ? open.data.items : []).map((s) => (
              <li key={s.id}>
                <Link
                  to={`/refill/session/${s.id}`}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 shadow-card"
                >
                  <span>
                    <span className="ltr-text block font-mono text-sm font-semibold text-ink">
                      {s.machine.code}
                    </span>
                    <span className="block text-sm text-subtle">
                      {s.machine.name} · {formatDateTime(s.startedAt, i18n.language)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand">
                    {t('refillApp.home.continue')} · {s.placed}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
