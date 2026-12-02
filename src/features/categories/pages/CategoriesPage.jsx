import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import PageHeader from '../../../components/PageHeader';
import Splash from '../../../components/Splash';
import StatusBadge from '../../../components/StatusBadge';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { buildCategoryTree, flattenTree, localized } from '../../../utils/localized';
import { useListCategoriesQuery } from '../api';
import CategoryDrawer from '../components/CategoryDrawer';

export default function CategoriesPage() {
  const { t, i18n } = useTranslation();
  const canWrite = useCan('products:write');
  const { data, error, isLoading, refetch } = useListCategoriesQuery();
  const [drawer, setDrawer] = useState(null);
  const rows = useMemo(() => flattenTree(buildCategoryTree(data || [])), [data]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('categories.title')}
        subtitle={t('categories.subtitle')}
        action={
          <Can permission="products:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('categories.new')}
            </Button>
          </Can>
        }
      />
      {error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : isLoading ? (
        <Splash />
      ) : rows.length === 0 ? (
        <EmptyState title={t('categories.empty.title')} hint={t('categories.empty.hint')} />
      ) : (
        <ul className="divide-y divide-line/70 overflow-hidden rounded-lg border border-line/60 bg-surface shadow-card">
          {rows.map(({ category, depth }) => (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => setDrawer({ mode: 'edit', category })}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-canvas focus:bg-canvas focus:outline-none"
                style={{ paddingInlineStart: `${1 + depth * 1.5}rem` }}
              >
                <span className="text-sm text-ink">
                  {localized(category.translations, i18n.language)}
                </span>
                <StatusBadge tone={category.isActive ? 'success' : 'neutral'}>
                  {category.isActive ? t('common.active') : t('common.inactive')}
                </StatusBadge>
              </button>
            </li>
          ))}
        </ul>
      )}
      {drawer && (
        <CategoryDrawer
          key={drawer.category ? drawer.category.id : 'new'}
          mode={drawer.mode}
          category={drawer.category}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
