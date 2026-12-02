import { ShieldOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import LanguageSwitcher from '../../../components/LanguageSwitcher';
import { useLogoutMutation } from '../authApi';

export default function NoAccessPage() {
  const { t } = useTranslation();
  const [logout, { isLoading }] = useLogoutMutation();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
      <ShieldOff size={36} className="text-subtle" aria-hidden="true" />
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t('noAccess.title')}</h1>
      <p className="max-w-md text-sm text-subtle">{t('noAccess.message')}</p>
      <div className="flex items-center gap-3">
        <LanguageSwitcher />
        <Button variant="secondary" loading={isLoading} onClick={() => logout()}>
          {t('common.logout')}
        </Button>
      </div>
    </div>
  );
}
