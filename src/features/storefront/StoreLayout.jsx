import { Suspense, useCallback, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { MapPin, ShoppingBag, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ErrorState from '../../components/ErrorState';
import Logo from '../../components/Logo';
import Splash from '../../components/Splash';
import { useListStoreCountriesQuery } from './storeApi';
import { StoreContext } from './storeContext';
import { chooseCountry, loadStoredCountry, saveStoredCountry } from './storeCountry';

// Pages a shopper reaches from a machine QR or an email link: keep them free of shopping chrome.
const FOCUSED = ['/m/', '/orders/', '/pay/', '/pickup'];

const SECTIONS = [
  { to: '/', end: true, icon: ShoppingBag, key: 'products' },
  { to: '/machines', icon: MapPin, key: 'machines' },
  { to: '/account', icon: UserRound, key: 'account' },
];

const topLink = ({ isActive }) =>
  `inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
    isActive ? 'text-brand' : 'text-subtle hover:text-ink'
  }`;
const tabLink = ({ isActive }) =>
  `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus:outline-none focus-visible:bg-brand-soft ${
    isActive ? 'text-brand' : 'text-subtle'
  }`;

export default function StoreLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const focused = FOCUSED.some((prefix) => pathname.startsWith(prefix));
  const countriesQuery = useListStoreCountriesQuery();
  const countries = useMemo(
    () => (countriesQuery.data ? countriesQuery.data.items : []),
    [countriesQuery.data],
  );
  const [picked, setPicked] = useState(loadStoredCountry);
  const country = chooseCountry(
    countries,
    picked,
    typeof navigator === 'undefined' ? '' : navigator.language,
  );
  const setCountry = useCallback((code) => {
    saveStoredCountry(code);
    setPicked(code);
  }, []);
  const countryInfo = countries.find((c) => c.code === country) || null;
  const value = useMemo(
    () => ({ country, countryInfo, countries, setCountry }),
    [country, countryInfo, countries, setCountry],
  );

  return (
    <div className="store-theme flex min-h-full flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-20 bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link
            to="/"
            aria-label={t('common.appName')}
            className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            <Logo withName name={t('common.appName')} />
          </Link>
          {!focused && (
            <nav aria-label={t('store.nav.label')} className="ms-4 hidden gap-1 md:flex">
              {SECTIONS.slice(0, 2).map((s) => (
                <NavLink key={s.key} to={s.to} end={s.end} className={topLink}>
                  {t(`store.nav.${s.key}`)}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="ms-auto flex items-center gap-2">
            <Link
              to="/account"
              aria-label={t('store.nav.account')}
              className={`h-10 w-10 items-center justify-center rounded-md text-ink hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                focused ? 'flex' : 'hidden md:flex'
              }`}
            >
              <UserRound size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>
        {!focused && (
          <p className="bg-ink px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
            {t('store.announce')}
          </p>
        )}
      </header>

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 ${focused ? '' : 'pb-24 md:pb-10'}`}
      >
        {countriesQuery.isError ? (
          <ErrorState message={t('store.loadError')} onRetry={countriesQuery.refetch} />
        ) : countriesQuery.isLoading || !countryInfo ? (
          <Splash />
        ) : (
          <StoreContext.Provider value={value}>
            <Suspense fallback={<Splash />}>
              <Outlet />
            </Suspense>
          </StoreContext.Provider>
        )}
      </main>

      {!focused && (
        <footer className="mb-16 border-t border-line md:mb-0">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-8 text-sm text-subtle sm:flex-row sm:justify-between">
            <span className="flex items-center gap-2">
              <Logo size={20} />
              {t('store.footer')}
            </span>
            <span className="flex gap-4">
              {SECTIONS.map((s) => (
                <Link key={s.key} to={s.to} className="hover:text-ink">
                  {t(`store.nav.${s.key}`)}
                </Link>
              ))}
            </span>
          </div>
        </footer>
      )}

      {!focused && (
        <nav
          aria-label={t('store.nav.tabs')}
          className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {SECTIONS.map((s) => (
            <NavLink key={s.key} to={s.to} end={s.end} className={tabLink}>
              <s.icon size={20} aria-hidden="true" />
              {t(`store.nav.${s.key}`)}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
