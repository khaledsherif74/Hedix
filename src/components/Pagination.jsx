import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './Button';

export default function Pagination({ page, pageSize, total, onChange }) {
  const { t } = useTranslation();
  if (!total) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return (
    <nav
      className="flex items-center justify-between gap-3 text-sm text-subtle"
      aria-label="pagination"
    >
      <span>{t('common.showing', { from, to, total })}</span>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={16} className="rtl:rotate-180" aria-hidden="true" />
          {t('common.previous')}
        </Button>
        <Button variant="secondary" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          {t('common.next')}
          <ChevronRight size={16} className="rtl:rotate-180" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
