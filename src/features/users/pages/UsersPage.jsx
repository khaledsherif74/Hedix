import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import DataTable from '../../../components/DataTable';
import ListToolbar from '../../../components/ListToolbar';
import PageHeader from '../../../components/PageHeader';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { pillSelectClass } from '../../../components/FormField';
import { useCan } from '../../../hooks/usePermission';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { useCountryOptions } from '../../countries/hooks';
import { useListRolesQuery } from '../../roles/api';
import { useListUsersQuery } from '../api';
import UserDrawer from '../components/UserDrawer';

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const canWrite = useCan('users:write');
  const canReadRoles = useCan('roles:read');
  const countries = useCountryOptions();
  const { data: roles = [] } = useListRolesQuery(undefined, { skip: !canReadRoles });
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [isActive, setIsActive] = useState('');
  const [roleId, setRoleId] = useState('');
  const [countryId, setCountryId] = useState('');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(null);

  const params = useMemo(
    () => ({
      page,
      pageSize: 20,
      ...(search ? { search } : {}),
      ...(isActive !== '' ? { isActive } : {}),
      ...(roleId ? { roleId } : {}),
      ...(countryId ? { countryId } : {}),
    }),
    [page, search, isActive, roleId, countryId],
  );
  const { data, error, isLoading, isFetching, refetch } = useListUsersQuery(params);
  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const columns = [
    {
      key: 'fullName',
      header: t('users.columns.name'),
      render: (u) => (
        <div>
          <p className="font-medium">{u.fullName}</p>
          <p className="ltr-text text-xs text-subtle">{u.email}</p>
        </div>
      ),
    },
    { key: 'role', header: t('users.columns.role'), render: (u) => u.role.name },
    {
      key: 'access',
      header: t('users.columns.access'),
      render: (u) =>
        u.scopes.length === 0
          ? t('users.access.global')
          : t('users.access.scopes', { count: u.scopes.length }),
    },
    {
      key: 'isActive',
      header: t('users.columns.status'),
      render: (u) => (
        <StatusBadge tone={u.isActive ? 'success' : 'neutral'}>
          {u.isActive ? t('common.active') : t('common.inactive')}
        </StatusBadge>
      ),
    },
    {
      key: 'lastLoginAt',
      header: t('users.columns.lastLogin'),
      render: (u) => (
        <span className="text-subtle">
          {u.lastLoginAt ? formatDateTime(u.lastLoginAt, i18n.language) : t('common.never')}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        action={
          <Can permission="users:write">
            <Button onClick={() => setDrawer({ mode: 'create' })}>
              <Plus size={16} aria-hidden="true" />
              {t('users.new')}
            </Button>
          </Can>
        }
      />
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('users.searchPlaceholder')}
        isActive={isActive}
        onIsActive={(v) => {
          setIsActive(v);
          setPage(1);
        }}
      >
        {canReadRoles && (
          <select
            aria-label={t('users.columns.role')}
            value={roleId}
            onChange={reset(setRoleId)}
            className={pillSelectClass}
          >
            <option value="">{t('users.allRoles')}</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label={t('users.fields.country')}
          value={countryId}
          onChange={reset(setCountryId)}
          className={pillSelectClass}
        >
          <option value="">{t('common.allCountries')}</option>
          {countries.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={(user) => setDrawer({ mode: 'edit', user })}
        emptyTitle={t('users.empty.title')}
        emptyHint={t('users.empty.hint')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      {drawer && (
        <UserDrawer
          key={drawer.user ? drawer.user.id : 'new'}
          mode={drawer.mode}
          user={drawer.user}
          canWrite={canWrite}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
