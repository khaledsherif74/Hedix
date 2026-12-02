import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { errorMessage, getApiError } from '../../../utils/apiError';
import BoxTile from '../components/BoxTile';
import ReservationWindow from '../components/ReservationWindow';
import { RELEASE_STEPS, loadPickupToken, releaseStep, savePickupToken } from '../orderRules';
import { useGetPickupQuery, useOpenBoxMutation } from '../storeApi';

const BLOCKERS = [
  'TOO_EARLY',
  'WINDOW_CLOSED',
  'NOT_READY',
  'ALLOCATION_INVALID',
  'MACHINE_UNAVAILABLE',
  'SLOT_NOT_READY',
  'NO_OUTPUT',
];
const blockerText = (t, reason) =>
  t(`store.pickup.blockers.${BLOCKERS.includes(reason) ? reason : 'other'}`);

function ReleaseSteps({ release }) {
  const { t } = useTranslation();
  const current = releaseStep(release);
  return (
    <ol className="space-y-2" aria-label={t('store.pickup.progress')}>
      {RELEASE_STEPS.map((step, i) => {
        const done = i < current || (i === current && step === 'done');
        return (
          <li
            key={step}
            aria-current={i === current ? 'step' : undefined}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
              done
                ? 'bg-ok/10 text-ok'
                : i === current
                  ? 'bg-ink text-surface'
                  : 'bg-surface text-subtle'
            }`}
          >
            {done ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <span aria-hidden="true" className="ltr-text font-mono">
                {i + 1}
              </span>
            )}
            {t(`store.pickup.steps.${step}`)}
          </li>
        );
      })}
    </ol>
  );
}

export default function PickupPage() {
  const { token: linkToken } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [token] = useState(() => {
    if (linkToken) savePickupToken(linkToken);
    return linkToken || loadPickupToken();
  });
  useEffect(() => {
    if (linkToken) navigate('/pickup', { replace: true });
  }, [linkToken, navigate]);

  const [poll, setPoll] = useState(0);
  const query = useGetPickupQuery({ token }, { skip: !token, pollingInterval: poll });
  const [openBox, { isLoading: opening }] = useOpenBoxMutation();
  const [failure, setFailure] = useState('');
  const data = query.data;
  const releasing = Boolean(data && data.status === 'RELEASING');
  useEffect(() => setPoll(releasing ? 2000 : 0), [releasing]);

  if (!token) {
    return <EmptyState title={t('store.pickup.noToken')} hint={t('store.order.noTokenHint')} />;
  }
  if (query.isLoading) return <Splash />;
  if (query.isError && !data) {
    const err = getApiError(query.error);
    if (err && err.status === 404) {
      return <EmptyState title={t('store.pickup.notFound')} hint={t('store.order.noTokenHint')} />;
    }
    return (
      <ErrorState message={errorMessage(t, err) || t('store.loadError')} onRetry={query.refetch} />
    );
  }

  const onOpen = async () => {
    setFailure('');
    try {
      await openBox({ token }).unwrap();
    } catch (e) {
      const err = getApiError(e);
      setFailure(err && err.reason ? blockerText(t, err.reason) : errorMessage(t, err));
    }
    query.refetch();
  };

  const ready = data.status === 'READY_FOR_PICKUP';
  const shown =
    ready && data.reservation && data.reservation.status === 'RESERVED' ? 'RESERVED' : data.status;
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section className="space-y-2">
        <span className="ltr-text font-mono text-xs text-subtle">{data.code}</span>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          {t(`store.pickup.title.${shown}`, { defaultValue: t('store.pickup.title.other') })}
        </h1>
        <p role="status" className="text-sm text-ink">
          {t(`store.pickup.text.${shown}`, {
            defaultValue: t('store.pickup.text.other'),
            box: data.item.boxCode,
          })}
        </p>
      </section>

      {data.reservation && (
        <ReservationWindow reservation={data.reservation} timeZone={data.machine.timezone} />
      )}

      <section
        aria-label={t('store.pickup.where')}
        className="flex items-center gap-5 rounded-lg border border-line bg-surface p-4"
      >
        <BoxTile code={data.item.boxCode} caption={t('store.order.box')} />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-ink">{data.item.productName}</p>
          <p className="text-sm text-subtle">
            {data.machine.locationName}
            {data.machine.city ? ` · ${data.machine.city}` : ''}
          </p>
          <p className="ltr-text font-mono text-xs text-subtle">{data.machine.code}</p>
        </div>
      </section>

      {ready && data.canOpen && (
        <div className="space-y-2">
          <Button loading={opening} onClick={onOpen} className="min-h-14 w-full text-base">
            {t('store.pickup.open')}
          </Button>
          <p className="text-center text-xs text-subtle">{t('store.pickup.openNote')}</p>
        </div>
      )}
      {ready && !data.canOpen && (
        <div role="alert" className="space-y-3 rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
          <p>{blockerText(t, data.blocker)}</p>
          <Button variant="secondary" onClick={() => query.refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {failure && (
        <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
          {failure}
        </p>
      )}

      {(releasing || data.status === 'FULFILLED') && data.release && (
        <ReleaseSteps release={data.release} />
      )}
    </div>
  );
}
