import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Menu, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { selectUser } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import { activeItemKey, activeTabKey, tabsFor } from '../features/admin/navConfig';
import Logo from '../components/Logo';
import { initials } from '../utils/format';

const tabClass = (on) =>
  `inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
    on ? 'bg-ink text-surface' : 'text-ink hover:bg-canvas'
  }`;

const subTabClass = (on) =>
  `inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold ${
    on ? 'bg-brand-soft text-brand' : 'text-subtle hover:bg-surface hover:text-ink'
  }`;

export default function Topbar({ onMenu }) {
  const { t } = useTranslation();
  const user = useSelector(selectUser);
  const { pathname } = useLocation();
  const [logout, { isLoading }] = useLogoutMutation();

  const tabs = tabsFor(user);
  const activeTab = tabs.find((tab) => tab.key === activeTabKey(tabs, pathname));
  const activeItem = activeItemKey(pathname);
  const subItems = activeTab && activeTab.items.length > 1 ? activeTab.items : [];

  return (
    <header className="space-y-2 px-4 pt-4 md:px-7 print:hidden">
      <div className="flex items-center gap-3 rounded-full bg-surface py-2 ps-4 pe-3 shadow-card">
        <button
          type="button"
          onClick={onMenu}
          aria-label={t('common.menu')}
          className="rounded-full p-2 text-subtle hover:bg-canvas md:hidden"
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <Logo withName name={t('common.appName')} nameClassName="hidden sm:inline" />
        <nav className="hidden flex-wrap gap-1 md:flex" aria-label={t('common.menu')}>
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              to={tab.path}
              aria-current={tab.key === (activeTab && activeTab.key) ? 'page' : undefined}
              className={tabClass(tab.key === (activeTab && activeTab.key))}
            >
              {t(tab.labelKey)}
            </Link>
          ))}
        </nav>
        <div className="flex-1" />
        <Link
          to="/admin/profile"
          aria-label={t('profile.open')}
          className="flex items-center gap-2 rounded-full p-0.5 pe-2 hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-full bg-brand text-xs font-bold text-brand-ink"
          >
            {initials(user && user.fullName)}
          </span>
          <div className="hidden text-start leading-tight lg:block">
            <p className="text-sm font-semibold text-ink">{user && user.fullName}</p>
            <p className="text-xs text-subtle">{user && user.role.name}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          disabled={isLoading}
          aria-label={t('common.logout')}
          title={t('common.logout')}
          className="rounded-full p-2 text-subtle hover:bg-canvas hover:text-ink disabled:opacity-50"
        >
          <LogOut size={18} className="rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
      {subItems.length > 0 && (
        <nav className="flex gap-1 overflow-x-auto px-1 pb-1" aria-label={t('common.submenu')}>
          {subItems.map((item) => (
            <Link
              key={item.key}
              to={item.path}
              aria-current={item.key === activeItem ? 'page' : undefined}
              className={subTabClass(item.key === activeItem)}
            >
              {t(item.labelKey)}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
