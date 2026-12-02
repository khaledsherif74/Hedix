import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, QrCode } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import Tabs from '../../../components/Tabs';
import { useCan } from '../../../hooks/usePermission';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useGetMachineQuery } from '../api';
import CommissioningCard from '../components/CommissioningCard';
import DevicesPanel from '../components/DevicesPanel';
import EventsPanel from '../components/EventsPanel';
import MachineDrawer from '../components/MachineDrawer';
import MappingPanel from '../components/MappingPanel';
import Section from '../components/Section';
import SensorsPanel from '../components/SensorsPanel';
import SlotsPanel from '../components/SlotsPanel';
import StatusActions from '../components/StatusActions';
import ContentsPanel from '../../refill/components/ContentsPanel';
import { CONNECTIVITY_TONE, STATUS_TONE, canCommission, canEditStructure } from '../machineRules';

const TABS = ['overview', 'devices', 'slots', 'sensors', 'mapping', 'events'];
const TABS_WITH_CONTENTS = [
  'overview',
  'devices',
  'slots',
  'contents',
  'sensors',
  'mapping',
  'events',
];

function Overview({ machine }) {
  const { t, i18n } = useTranslation();
  const s = machine.summary;
  const facts = [
    ['location', machine.location ? machine.location.name : ''],
    ['country', machine.country ? machine.country.name : ''],
    ['publicCode', machine.publicCode],
    [
      'commissionedAt',
      machine.commissionedAt
        ? formatDateTime(machine.commissionedAt, i18n.language)
        : t('common.never'),
    ],
    [
      'lastHeartbeat',
      machine.lastHeartbeatAt
        ? formatDateTime(machine.lastHeartbeatAt, i18n.language)
        : t('common.never'),
    ],
  ];
  const counts = [
    ['slots', s.slots],
    ['available', s.available],
    ['faulted', s.faulted],
    ['disabled', s.disabled],
    ['mapped', s.mapped],
    ['unmapped', s.unmapped],
  ];
  return (
    <div className="space-y-4">
      <Section>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs text-subtle">{t(`machines.overview.${key}`)}</dt>
              <dd className="ltr-text text-sm text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {machine.notes && (
          <div>
            <p className="text-xs text-subtle">{t('machines.fields.notes')}</p>
            <p className="whitespace-pre-wrap text-sm text-ink">{machine.notes}</p>
          </div>
        )}
      </Section>
      <Section title={t('machines.overview.summary')}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {counts.map(([key, value]) => (
            <div key={key} className="rounded-lg bg-surface-2 px-4 py-3">
              <dt className="text-xs text-subtle">{t(`machines.overview.counts.${key}`)}</dt>
              <dd className="ltr-text text-2xl font-extrabold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}

export default function MachineDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const canWrite = useCan('machines:write');
  const canCommissionRight = useCan('machines:commission');
  const canReadRefill = useCan('refill:read');
  const canUnload = useCan('refill:unload');
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);
  const { data: machine, error, isLoading, refetch } = useGetMachineQuery(id);

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/machines"
          className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
        >
          <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
          {t('machines.detail.back')}
        </Link>
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );
  }
  if (isLoading || !machine) return <Splash />;

  const editable = canEditStructure(machine.status);

  return (
    <div className="space-y-4">
      <Link
        to="/admin/machines"
        className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
      >
        <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden="true" />
        {t('machines.detail.back')}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
            <span className="ltr-text font-mono">{machine.code}</span> · {machine.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={STATUS_TONE[machine.status]}>
              {t(`machines.status.${machine.status}`)}
            </StatusBadge>
            <StatusBadge tone={CONNECTIVITY_TONE[machine.connectivity]}>
              {t(`machines.connectivity.${machine.connectivity}`)}
            </StatusBadge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={14} aria-hidden="true" />
              {t('common.edit')}
            </Button>
          )}
          <Link
            to={`/admin/machines/${machine.id}/labels`}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2"
          >
            <QrCode size={14} aria-hidden="true" />
            {t('machines.detail.labels')}
          </Link>
          {canWrite && <StatusActions machine={machine} />}
        </div>
      </div>

      {canCommission(machine.status) && (
        <CommissioningCard machine={machine} canCommission={canCommissionRight} />
      )}
      {!editable && machine.status !== 'DRAFT' && (
        <p className="rounded-lg bg-surface-2 px-4 py-3 text-sm text-subtle">
          {t(
            machine.status === 'RETIRED'
              ? 'machines.detail.retiredLocked'
              : 'machines.detail.structureLocked',
          )}
        </p>
      )}

      <Tabs
        label={t('machines.detail.tabsLabel')}
        value={tab}
        onChange={setTab}
        tabs={(canReadRefill ? TABS_WITH_CONTENTS : TABS).map((key) => ({
          key,
          label: t(`machines.detail.tabs.${key}`),
        }))}
      />

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'overview' && <Overview machine={machine} />}
        {tab === 'devices' && (
          <DevicesPanel
            machine={machine}
            canWrite={canWrite}
            canCommission={canCommissionRight}
            editable={editable}
          />
        )}
        {tab === 'slots' && (
          <SlotsPanel machine={machine} canWrite={canWrite} editable={editable} />
        )}
        {tab === 'contents' && canReadRefill && (
          <ContentsPanel machineId={machine.id} canUnload={canUnload} />
        )}
        {tab === 'sensors' && (
          <SensorsPanel machine={machine} canWrite={canWrite} editable={editable} />
        )}
        {tab === 'mapping' && (
          <MappingPanel machine={machine} canEdit={canCommissionRight && editable} />
        )}
        {tab === 'events' && <EventsPanel machine={machine} />}
      </div>

      {editing && (
        <MachineDrawer
          mode="edit"
          machine={machine}
          canWrite={canWrite}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
