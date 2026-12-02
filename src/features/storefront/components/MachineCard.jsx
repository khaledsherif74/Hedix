import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import StatusBadge from '../../../components/StatusBadge';

export default function MachineCard({ machine }) {
  const { t } = useTranslation();
  return (
    <Link
      to={`/m/${encodeURIComponent(machine.code)}`}
      className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="ltr-text font-mono text-xs text-subtle">{machine.code}</span>
        <StatusBadge tone={machine.online ? 'success' : 'danger'}>
          {machine.online ? t('store.machines.online') : t('store.machines.offline')}
        </StatusBadge>
      </div>
      <span className="text-base font-bold tracking-tight text-ink">{machine.locationName}</span>
      <span className="text-sm text-subtle">
        {[machine.city, machine.partnerName].filter(Boolean).join(' · ')}
      </span>
      <span className="text-sm text-ink">
        {t('store.machines.inside', { count: machine.available })}
      </span>
    </Link>
  );
}
