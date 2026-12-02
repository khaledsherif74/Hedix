import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n';

// Phase 10e: the language picker of the profile pages (shopper and staff); replaces the navbar select.
export default function LanguageChoice({ labelledBy, onChange }) {
  const { i18n } = useTranslation();
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-3 gap-2">
      {LANGUAGES.map((l) => {
        const on = i18n.language === l.code;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={on}
            lang={l.code}
            onClick={() => {
              i18n.changeLanguage(l.code);
              if (onChange) onChange(l.code);
            }}
            className={`min-h-12 rounded-md border text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
              on
                ? 'border-brand bg-brand text-brand-ink'
                : 'border-line bg-surface text-ink hover:border-brand'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
}
