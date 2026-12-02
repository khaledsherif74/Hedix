import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DataTable from '../../../components/DataTable';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import Section from '../../machines/components/Section';
import { useGetRefillSessionQuery } from '../api';
import SlotBoard from '../components/SlotBoard';
import { ITEM_TONE, SESSION_TONE, isMismatch, reasonRows, scanTone } from '../refillRules';

const COUNTS = ['placed', 'cancelled', 'open', 'scans', 'rejected', 'mismatches'];

export default function RefillSessionDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const { data: s, error, isLoading, refetch } = useGetRefillSessionQuery(id);

  const back = (
    <Link
      to="/admin/refill"
      className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
    >
      <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
      {t('refill.detail.back')}
    </Link>
  );
  if (error) {
    return (
      <div className="space-y-4">
        {back}
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );
  }
  if (isLoading || !s) return <Splash />;

  const when = (v) => (v ? formatDateTime(v, i18n.language) : '—');
  const reasons = reasonRows(s.summary.rejectedByReason);

  const stepColumns = [
    {
      key: 'unit',
      header: t('refill.steps.unit'),
      render: (i) => (
        <span>
          <span className="ltr-text font-mono text-xs">{i.unit.code}</span>
          {i.unit.productName ? ` · ${i.unit.productName}` : ''}
        </span>
      ),
    },
    {
      key: 'rec',
      header: t('refill.steps.recommended'),
      render: (i) => (
        <span className="ltr-text font-mono text-xs">
          {i.recommendedSlot ? i.recommendedSlot.code : ''}
        </span>
      ),
    },
    {
      key: 'target',
      header: t('refill.steps.target'),
      render: (i) => (
        <span className="ltr-text font-mono text-xs">{i.targetSlot ? i.targetSlot.code : ''}</span>
      ),
    },
    {
      key: 'status',
      header: t('refill.steps.status'),
      render: (i) => (
        <StatusBadge tone={ITEM_TONE[i.status]}>{t(`refill.itemStatus.${i.status}`)}</StatusBadge>
      ),
    },
    {
      key: 'at',
      header: t('refill.steps.time'),
      render: (i) => when(i.placedAt || i.cancelledAt || i.createdAt),
    },
  ];

  const scanColumns = [
    { key: 'at', header: t('refill.scans.time'), render: (x) => when(x.createdAt) },
    { key: 'kind', header: t('refill.scans.kind'), render: (x) => t(`refill.scanKinds.${x.kind}`) },
    {
      key: 'result',
      header: t('refill.scans.result'),
      render: (x) => <StatusBadge tone={scanTone(x)}>{t(`refill.result.${x.result}`)}</StatusBadge>,
    },
    {
      key: 'reason',
      header: t('refill.scans.reason'),
      render: (x) =>
        x.reasonCode ? (
          <span className={isMismatch(x) ? 'font-semibold text-danger' : 'text-ink'}>
            {t(`refill.reasons.${x.reasonCode}`, { defaultValue: x.message || x.reasonCode })}
          </span>
        ) : (
          ''
        ),
    },
    {
      key: 'unit',
      header: t('refill.scans.unit'),
      render: (x) => <span className="ltr-text font-mono text-xs">{x.unitCode || ''}</span>,
    },
    {
      key: 'slot',
      header: t('refill.scans.slot'),
      render: (x) => <span className="ltr-text font-mono text-xs">{x.slotCode || ''}</span>,
    },
    {
      key: 'raw',
      header: t('refill.scans.code'),
      render: (x) => (
        <code
          dir="ltr"
          className="block max-w-[14rem] truncate text-xs text-subtle"
          title={x.rawCode}
        >
          {x.rawCode}
        </code>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
            <span className="ltr-text font-mono">{s.code}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={SESSION_TONE[s.status]}>
              {t(`refill.status.${s.status}`)}
            </StatusBadge>
            <Link
              to={`/admin/machines/${s.machine.id}`}
              className="text-sm text-brand hover:underline"
            >
              <span className="ltr-text font-mono">{s.machine.code}</span> · {s.machine.name}
            </Link>
          </div>
        </div>
      </div>

      <Section>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-subtle">{t('refill.detail.operator')}</dt>
            <dd className="text-sm text-ink">{s.user ? s.user.fullName : ''}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('refill.detail.started')}</dt>
            <dd className="text-sm text-ink">{when(s.startedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('refill.detail.closed')}</dt>
            <dd className="text-sm text-ink">{when(s.closedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('refill.detail.note')}</dt>
            <dd className="text-sm text-ink">{s.closeNote || '—'}</dd>
          </div>
        </dl>
      </Section>

      <Section title={t('refill.detail.summary')}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COUNTS.map((key) => (
            <div
              key={key}
              className={`rounded-md border px-3 py-2 ${
                (key === 'rejected' || key === 'mismatches') && s.summary[key] > 0
                  ? 'border-danger/40 bg-danger/10'
                  : 'border-line'
              }`}
            >
              <dt className="text-xs text-subtle">{t(`refill.counts.${key}`)}</dt>
              <dd className="ltr-text text-lg font-semibold text-ink">{s.summary[key]}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-1">
          <h3 className="text-xs font-medium text-subtle">{t('refill.detail.rejections')}</h3>
          {reasons.length === 0 ? (
            <p className="text-sm text-subtle">{t('refill.detail.rejectionsNone')}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {reasons.map((r) => (
                <li
                  key={r.reason}
                  className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-1.5"
                >
                  <span className="text-ink">
                    {t(`refill.reasons.${r.reason}`, { defaultValue: r.reason })}
                  </span>
                  <span className="ltr-text font-semibold text-danger">{r.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      <Section title={t('refill.detail.board')}>
        <p className="text-sm text-subtle">{t('refill.detail.boardHelp')}</p>
        <SlotBoard slots={s.slots} />
      </Section>

      <Section title={t('refill.detail.steps')}>
        <DataTable
          columns={stepColumns}
          rows={s.items}
          emptyTitle={t('refill.detail.stepsEmpty')}
        />
      </Section>

      <Section title={t('refill.detail.scans')}>
        <DataTable
          columns={scanColumns}
          rows={s.scans}
          emptyTitle={t('refill.detail.scansEmpty')}
        />
      </Section>
    </div>
  );
}
