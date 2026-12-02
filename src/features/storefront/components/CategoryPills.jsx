import { useTranslation } from 'react-i18next';

// Collection tabs (10a): underlined like the Shopier store; still toggle buttons for filtering.
const tab = (on) =>
  `-mb-px min-h-11 whitespace-nowrap border-b-2 px-1 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
    on ? 'border-ink text-ink' : 'border-transparent text-subtle hover:text-ink'
  }`;

export default function CategoryPills({ categories, value, onChange }) {
  const { t } = useTranslation();
  if (!categories || categories.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={t('store.home.categories')}
      className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-line"
    >
      <button
        type="button"
        aria-pressed={!value}
        onClick={() => onChange('')}
        className={tab(!value)}
      >
        {t('store.home.allCategories')}
      </button>
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
          className={`${tab(value === c.id)} uppercase`}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
