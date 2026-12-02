import { useTranslation } from 'react-i18next';
import Spinner from './Spinner';

export default function Splash() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full items-center justify-center gap-2 text-subtle" role="status">
      <Spinner size={18} />
      <span className="text-sm">{t('common.loading')}</span>
    </div>
  );
}
