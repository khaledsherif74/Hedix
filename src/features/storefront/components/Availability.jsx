import { useTranslation } from 'react-i18next';
import StatusBadge from '../../../components/StatusBadge';

export default function Availability({ count, className = '' }) {
  const { t } = useTranslation();
  return (
    <span className={className}>
      <StatusBadge tone={count > 0 ? 'success' : 'neutral'}>
        {count > 0 ? t('store.available', { count }) : t('store.soldOut')}
      </StatusBadge>
    </span>
  );
}
