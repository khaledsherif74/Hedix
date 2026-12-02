import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function ForbiddenPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <Lock size={32} className="text-subtle" aria-hidden="true" />
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t('forbidden.title')}</h1>
      <p className="text-sm text-subtle">{t('forbidden.message')}</p>
    </div>
  );
}
