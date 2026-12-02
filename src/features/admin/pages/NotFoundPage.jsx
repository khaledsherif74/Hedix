import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t('notFound.title')}</h1>
      <Link to="/admin" className="text-sm text-brand hover:underline">
        {t('notFound.back')}
      </Link>
    </div>
  );
}
