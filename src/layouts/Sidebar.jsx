import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeftRight,
  BadgePercent,
  Landmark,
  Boxes,
  BarChart3,
  Building2,
  ClipboardList,
  Cpu,
  FolderTree,
  Globe,
  LayoutDashboard,
  Mail,
  MapPin,
  Package,
  PackagePlus,
  QrCode,
  ScrollText,
  Settings,
  ShieldCheck,
  Siren,
  ShoppingBag,
  Tags,
  Wallet,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { selectUser } from '../features/auth/authSlice';
import { activeItemKey, tabsFor } from '../features/admin/navConfig';
import Logo from '../components/Logo';

const ICONS = {
  LayoutDashboard,
  Globe,
  Building2,
  MapPin,
  Package,
  FolderTree,
  Tags,
  Boxes,
  QrCode,
  PackagePlus,
  ArrowLeftRight,
  Warehouse,
  Cpu,
  ClipboardList,
  Users,
  ShieldCheck,
  ScrollText,
  Settings,
  ShoppingBag,
  Wallet,
  Siren,
  BarChart3,
  BadgePercent,
  Landmark,
  Mail,
};

export default function Sidebar({ open, onClose }) {
  const { t } = useTranslation();
  const user = useSelector(selectUser);
  const { pathname } = useLocation();
  const tabs = tabsFor(user);
  const activeItem = activeItemKey(pathname);

  if (!open) return null;
  return (
    <div className="md:hidden print:hidden">
      <div className="fixed inset-0 z-20 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside className="fixed inset-y-0 start-0 z-30 flex w-72 flex-col rounded-e-lg bg-surface shadow-xl">
        <div className="flex h-16 items-center justify-between px-5">
          <Logo withName name={t('common.appName')} />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="rounded-full p-2 text-subtle hover:bg-canvas"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label={t('common.menu')}>
          {tabs.map((tab) => (
            <div key={tab.key}>
              <p className="mb-1 px-3 text-xs font-semibold text-subtle">{t(tab.labelKey)}</p>
              <ul className="space-y-0.5">
                {tab.items.map((item) => {
                  const Icon = ICONS[item.icon];
                  const on = item.key === activeItem;
                  return (
                    <li key={item.key}>
                      <Link
                        to={item.path}
                        onClick={onClose}
                        aria-current={on ? 'page' : undefined}
                        className={`flex items-center gap-2.5 rounded-full px-3 py-2.5 text-sm ${
                          on ? 'bg-brand-soft font-semibold text-brand' : 'text-ink hover:bg-canvas'
                        }`}
                      >
                        {Icon && <Icon size={16} aria-hidden="true" />}
                        {t(item.labelKey)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </div>
  );
}
