import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { searchInputClass, pillSelectClass } from './FormField';

export default function ListToolbar({
  search,
  onSearch,
  placeholder,
  isActive,
  onIsActive,
  children,
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-3">
      {onSearch && (
        <div className="relative w-full max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t('common.search')}
            placeholder={placeholder}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            className={`${searchInputClass} ps-10`}
          />
        </div>
      )}
      {onIsActive && (
        <select
          aria-label={t('common.status')}
          value={isActive}
          onChange={(e) => onIsActive(e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('common.all')}</option>
          <option value="true">{t('common.active')}</option>
          <option value="false">{t('common.inactive')}</option>
        </select>
      )}
      {children}
    </div>
  );
}
