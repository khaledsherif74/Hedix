import { Suspense, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import Logo from '../../components/Logo';
import Splash from '../../components/Splash';
import Toaster from '../../components/Toaster';
import { useLogoutMutation } from '../auth/authApi';
import { selectUser } from '../auth/authSlice';
import { clearLastKnown } from './lastKnown';
import { registerServiceWorker } from './registerServiceWorker';
import { useOnline } from './useOnline';

export default function RefillLayout() {
  const { t } = useTranslation();
  const user = useSelector(selectUser);
  const online = useOnline();
  const [logout, { isLoading }] = useLogoutMutation();

  useEffect(() => {
    registerServiceWorker();
  }, []);

  const signOut = async () => {
    clearLastKnown();
    await logout();
  };

  return (
    <div className="min-h-full bg-canvas text-ink">
      <header className="sticky top-0 z-10 bg-canvas/90 px-4 pt-3 pb-2 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 rounded-full bg-surface py-1.5 ps-4 pe-1.5 shadow-card">
          <div className="flex items-center gap-3">
            <Logo withName name={t('refillApp.title')} />
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${online ? 'text-ok' : 'text-warn'}`}
            >
              <span
                role="img"
                aria-label={online ? t('refillApp.online') : t('refillApp.offline')}
                title={online ? t('refillApp.online') : t('refillApp.offline')}
                className={`inline-block h-2.5 w-2.5 rounded-full ${online ? 'bg-ok' : 'bg-warn'}`}
              />
              <span aria-hidden="true" className="hidden min-[400px]:inline">
                {online ? t('refillApp.online') : t('refillApp.offline')}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <span className="hidden max-w-[8rem] truncate text-sm text-subtle sm:inline">
                {user.fullName}
              </span>
            )}
            <LanguageSwitcher />
            <button
              type="button"
              onClick={signOut}
              disabled={isLoading}
              aria-label={t('common.logout')}
              title={t('common.logout')}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-canvas disabled:opacity-50"
            >
              <LogOut size={18} className="rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg px-4 py-5">
        <Suspense fallback={<Splash />}>
          <Outlet />
        </Suspense>
      </main>
      <Toaster />
    </div>
  );
}
