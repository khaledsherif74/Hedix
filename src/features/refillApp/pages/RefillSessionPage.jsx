import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ConfirmDialog from '../../../components/ConfirmDialog';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { selectUser } from '../../auth/authSlice';
import {
  useCancelRefillItemMutation,
  useCloseRefillSessionMutation,
  useConfirmRefillItemMutation,
  useGetRefillSessionQuery,
  useNextRefillSlotMutation,
  useScanRefillSlotMutation,
  useScanRefillUnitMutation,
} from '../../refill/api';
import SlotBoard from '../../refill/components/SlotBoard';
import { pushToast } from '../../ui/uiSlice';
import CodeEntry from '../components/CodeEntry';
import OutcomeBanner from '../components/OutcomeBanner';
import StaffButton from '../components/StaffButton';
import { loadLastKnown, saveLastKnown } from '../lastKnown';
import { activeItem, emptySlotCount, isNetworkError, progressOf, stageOf } from '../staffRules';
import { useOnline } from '../useOnline';
import { useStaffAction } from '../useStaffAction';

function Summary({ session }) {
  const { t } = useTranslation();
  const s = session.summary;
  const rows = [
    ['placed', s.placed],
    ['cancelled', s.cancelled],
    ['rejected', s.rejected],
    ['mismatches', s.mismatches],
  ];
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-extrabold tracking-tight text-ink">
        {t('refillApp.stage.closed.title')}
      </h2>
      <dl className="grid grid-cols-2 gap-3">
        {rows.map(([key, value]) => (
          <div key={key} className="rounded-lg bg-surface px-4 py-3 shadow-card">
            <dt className="text-xs text-subtle">{t(`refill.counts.${key}`)}</dt>
            <dd className="ltr-text text-2xl font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <Link
        to="/refill"
        className="flex min-h-14 items-center justify-center rounded-xl bg-brand px-4 text-base font-semibold text-brand-ink shadow-lg"
      >
        {t('refillApp.stage.closed.back')}
      </Link>
    </div>
  );
}

export default function RefillSessionPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const online = useOnline();
  const action = useStaffAction();
  const [closing, setClosing] = useState(false);

  const { data, error, refetch } = useGetRefillSessionQuery(id);
  const [scanUnit] = useScanRefillUnitMutation();
  const [scanSlot] = useScanRefillSlotMutation();
  const [nextSlot] = useNextRefillSlotMutation();
  const [confirmItem] = useConfirmRefillItemMutation();
  const [cancelItem] = useCancelRefillItemMutation();
  const [closeSession] = useCloseRefillSessionMutation();

  useEffect(() => {
    if (data && user) saveLastKnown(user.id, data);
  }, [data, user]);

  const back = (
    <Link to="/refill" className="inline-flex min-h-10 items-center gap-1 text-sm text-brand">
      <ArrowLeft size={16} className="rtl:rotate-180" aria-hidden="true" />
      {t('refillApp.session.back')}
    </Link>
  );

  const cached =
    !data && error && isNetworkError(error) && user ? loadLastKnown(user.id, id) : null;
  if (!data && !cached) {
    if (error) {
      return (
        <div className="space-y-4">
          {back}
          <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
        </div>
      );
    }
    return <Splash />;
  }
  if (cached) {
    return (
      <div className="space-y-4">
        {back}
        <p role="status" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
          {t('refillApp.session.lastKnown', {
            time: formatDateTime(cached.savedAt, i18n.language),
          })}
        </p>
        <h1 className="text-lg font-bold text-ink">
          <span className="ltr-text font-mono">{cached.session.machine.code}</span> ·{' '}
          {cached.session.machine.name}
        </h1>
        <SlotBoard slots={cached.session.slots} />
        <StaffButton onClick={refetch} variant="secondary">
          {t('refillApp.banner.retry')}
        </StaffButton>
      </div>
    );
  }

  const session = data;
  const stage = stageOf(session);
  const item = activeItem(session);
  const recommended = item && item.recommendedSlot;
  const target = item && item.targetSlot;
  const locked = action.busy || !online;
  const progress = progressOf(session);

  const onUnit = (code) => action.run(() => scanUnit({ id, code }));
  const onSlot = (code) => action.run(() => scanSlot({ id, itemId: item.id, code }));
  const onNext = () => action.run(() => nextSlot({ id, itemId: item.id }));
  const onCancel = async () => {
    const ok = await action.run(() => cancelItem({ id, itemId: item.id }));
    if (ok) dispatch(pushToast('success', t('refillApp.toasts.cancelled')));
  };
  const onConfirm = async () => {
    const ok = await action.run(() => confirmItem({ id, itemId: item.id }));
    if (ok) {
      if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      dispatch(
        pushToast(
          'success',
          t('refillApp.toasts.loaded', { unit: item.unit.code, slot: target ? target.code : '' }),
        ),
      );
    }
  };
  const onClose = async () => {
    setClosing(false);
    const ok = await action.run(() => closeSession({ id }));
    if (ok) dispatch(pushToast('success', t('refillApp.toasts.closed')));
  };

  return (
    <div className="space-y-4">
      {back}
      <header className="space-y-1">
        <h1 className="text-lg font-bold text-ink">
          <span className="ltr-text font-mono">{session.machine.code}</span> ·{' '}
          {session.machine.name}
        </h1>
        <p className="text-sm text-subtle">
          <span className="ltr-text font-mono">{session.code}</span> · {t('refill.counts.placed')}:{' '}
          <span className="ltr-text font-semibold text-ink">{session.summary.placed}</span> ·{' '}
          {t('refillApp.session.emptySlots')}:{' '}
          <span className="ltr-text font-semibold text-ink">{emptySlotCount(session)}</span>
        </p>
        <div
          role="progressbar"
          aria-label={t('refillApp.session.progress')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          className="h-2 w-full overflow-hidden rounded-full bg-track"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${progress.percent}%` }} />
        </div>
      </header>

      {!online && (
        <p role="status" className="rounded-lg bg-warn/10 px-4 py-3 text-sm text-warn">
          {t('refillApp.session.offline')}
        </p>
      )}

      <OutcomeBanner
        outcome={action.outcome}
        onRetry={action.retry}
        onNextSlot={stage === 'SCAN_SLOT' ? onNext : undefined}
        onDismiss={action.dismiss}
        busy={action.busy}
      />

      {stage === 'CLOSED' && <Summary session={session} />}

      {stage === 'SCAN_UNIT' && (
        <section className="space-y-3" aria-label={t('refillApp.stage.scanUnit.title')}>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink">
            {t('refillApp.stage.scanUnit.title')}
          </h2>
          <p className="text-sm text-subtle">{t('refillApp.stage.scanUnit.hint')}</p>
          <CodeEntry onSubmit={onUnit} disabled={locked} placeholder="UNIT-000123" />
        </section>
      )}

      {stage === 'SCAN_SLOT' && (
        <section className="space-y-3" aria-label={t('refillApp.stage.scanSlot.title')}>
          <div className="rounded-lg bg-surface px-4 py-3 shadow-card">
            <p className="text-xs text-subtle">{t('refillApp.stage.unit')}</p>
            <p className="text-base font-semibold text-ink">
              <span className="ltr-text font-mono">{item.unit.code}</span>
              {item.unit.productName ? ` · ${item.unit.productName}` : ''}
            </p>
          </div>
          <div className="rounded-lg bg-brand-soft px-4 py-5 text-center">
            <p className="text-sm text-subtle">{t('refillApp.stage.scanSlot.title')}</p>
            <p className="ltr-text font-mono text-5xl font-bold text-brand">
              {recommended ? recommended.code : ''}
            </p>
          </div>
          <p className="text-sm text-subtle">{t('refillApp.stage.scanSlot.hint')}</p>
          <CodeEntry
            onSubmit={onSlot}
            disabled={locked}
            placeholder="HEDIX:S:…"
            inputLabel={t('refillApp.scan.type')}
          />
          <StaffButton variant="secondary" onClick={onNext} disabled={locked}>
            {t('refillApp.stage.scanSlot.next')}
          </StaffButton>
          <StaffButton variant="ghost" onClick={onCancel} disabled={locked}>
            {t('refillApp.stage.cancel')}
          </StaffButton>
        </section>
      )}

      {stage === 'CONFIRM' && (
        <section className="space-y-3" aria-label={t('refillApp.stage.confirm.title')}>
          <div className="rounded-lg bg-ok/10 px-4 py-5 text-center">
            <p className="text-sm text-subtle">
              <span className="ltr-text font-mono">{item.unit.code}</span>
              {item.unit.productName ? ` · ${item.unit.productName}` : ''}
            </p>
            <p className="text-lg font-bold text-ink">
              {t('refillApp.stage.confirm.title')}{' '}
              <span className="ltr-text font-mono text-4xl">{target ? target.code : ''}</span>
            </p>
          </div>
          <p className="text-sm text-subtle">{t('refillApp.stage.confirm.hint')}</p>
          <StaffButton onClick={onConfirm} loading={action.busy} disabled={!online}>
            {t('refillApp.stage.confirm.done')}
          </StaffButton>
          <StaffButton variant="ghost" onClick={onCancel} disabled={locked}>
            {t('refillApp.stage.cancel')}
          </StaffButton>
        </section>
      )}

      <details className="rounded-lg bg-surface px-4 py-3 shadow-card">
        <summary className="min-h-10 cursor-pointer text-base font-medium text-ink">
          {t('refillApp.session.slots')}
        </summary>
        <div className="pt-3">
          <SlotBoard slots={session.slots} />
        </div>
      </details>

      {stage !== 'CLOSED' && (
        <StaffButton variant="secondary" onClick={() => setClosing(true)} disabled={locked}>
          {t('refillApp.session.close')}
        </StaffButton>
      )}

      <ConfirmDialog
        open={closing}
        title={t('refillApp.session.closeTitle')}
        message={t('refillApp.session.closeMessage')}
        confirmLabel={t('refillApp.session.closeConfirm')}
        onConfirm={onClose}
        onCancel={() => setClosing(false)}
      />
    </div>
  );
}
