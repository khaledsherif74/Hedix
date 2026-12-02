import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import PageHeader from '../../../components/PageHeader';
import StatusBadge from '../../../components/StatusBadge';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useListRolesQuery } from '../api';
import RoleDrawer from '../components/RoleDrawer';

export default function RolesPage() {
  const { t } = useTranslation();
  const canWrite = useCan('roles:write');
  const { data, error, isLoading, isFetching, refetch } = useListRolesQuery();
  const [drawer, setDrawer] = useState(null);

  const typeOf = (r) => (r.isGlobal ? 'global' : r.isSystem ? 'system' : 'custom');
  const columns = [
    { key: 'name', header: t('roles.columns.name') },
    {
      key: 'code',
      header: t('roles.columns.code'),
      render: (r) => <span className="ltr-text font-mono text-xs">{r.code}</span>,
    },
    {
      key: 'type',
      header: t('roles.columns.type'),
      render: (r) => (
        <StatusBadge tone={r.isGlobal ? 'warning' : r.isSystem ? 'neutral' : 'success'}>
          {t(`roles.types.${typeOf(r)}`)}
        </StatusBadge>
      ),
    },
    {
      key: 'permissions',
      header: t('roles.columns.permissions'),
      render: (r) => r.permissions.length,
    },
    { key: 'userCount', header: t('roles.columns.users') },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('roles.title')}
        subtitle={t('roles.subtitle')}
        action={
          <Can permission="roles:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('roles.new')}
            </Button>
          </Can>
        }
      />
      <DataTable
        columns={columns}
        rows={data || []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(role) => setDrawer({ mode: 'edit', role })}
        emptyTitle={t('roles.empty.title')}
        emptyHint={t('roles.empty.hint')}
      />
      {drawer && (
        <RoleDrawer
          key={drawer.role ? drawer.role.id : 'new'}
          mode={drawer.mode}
          role={drawer.role}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
