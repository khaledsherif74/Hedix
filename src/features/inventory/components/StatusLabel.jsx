import { useTranslation } from 'react-i18next';
import StatusBadge from '../../../components/StatusBadge';

const TONE = {
  IN_WAREHOUSE: 'success',
  IN_SLOT: 'success',
  HELD: 'warning',
  RESERVED: 'warning',
  SOLD: 'neutral',
  DAMAGED: 'danger',
  LOST: 'danger',
};

export default function StatusLabel({ status }) {
  const { t } = useTranslation();
  return (
    <StatusBadge tone={TONE[status] || 'neutral'}>{t(`inventory.statuses.${status}`)}</StatusBadge>
  );
}
