import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { categoryOptions } from '../../utils/localized';
import { useListCategoriesQuery } from './api';

export function useCategoryOptions(excludeId) {
  const { i18n } = useTranslation();
  const { data, isLoading } = useListCategoriesQuery();
  return useMemo(() => {
    const items = data || [];
    return {
      isLoading,
      items,
      byId: Object.fromEntries(items.map((c) => [c.id, c])),
      options: categoryOptions(items, i18n.language, excludeId),
    };
  }, [data, isLoading, i18n.language, excludeId]);
}
