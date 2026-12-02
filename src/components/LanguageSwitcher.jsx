import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n';

export default function LanguageSwitcher({ className = '' }) {
  const { t, i18n } = useTranslation();
  return (
    <select
      aria-label={t('common.language')}
      value={i18n.language}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      className={`rounded-full border border-transparent bg-canvas px-2.5 py-2 sm:px-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/40 ${className}`}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}
