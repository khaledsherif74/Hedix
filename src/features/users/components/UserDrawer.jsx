import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import SelectField from '../../../components/SelectField';
import { pushToast } from '../../ui/uiSlice';
import { selectUser } from '../../auth/authSlice';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { canGrantRole } from '../../../utils/rbac';
import { LOCALE_CODES } from '../../../i18n';
import { useCountryOptions } from '../../countries/hooks';
import { useLocationOptions } from '../../locations/hooks';
import { useListRolesQuery } from '../../roles/api';
import { useCreateUserMutation, useResetUserPasswordMutation, useUpdateUserMutation } from '../api';
import {
  buildUserUpdate,
  emptyUser,
  passwordIssue,
  toUserCreatePayload,
  userToValues,
  validateUser,
} from '../userForm';
import ScopesEditor from './ScopesEditor';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function UserDrawer({ mode, user, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const actor = useSelector(selectUser);
  const canReadRoles = useCan('roles:read');
  const isNew = mode === 'create';
  const isSelf = Boolean(user && actor && user.id === actor.id);
  const disabled = !canWrite;
  const lockPrivileged = disabled || isSelf;

  const countries = useCountryOptions();
  const locations = useLocationOptions();
  const { data: roles = [] } = useListRolesQuery(undefined, { skip: !canReadRoles });

  const [values, setValues] = useState(user ? userToValues(user) : emptyUser);
  const [errors, setErrors] = useState({});
  const [newPassword, setNewPassword] = useState('');
  const [createUser, createState] = useCreateUserMutation();
  const [updateUser, updateState] = useUpdateUserMutation();
  const [resetPassword, resetState] = useResetUserPasswordMutation();

  const assignable = roles.filter((r) => canGrantRole(actor, r) || (user && r.id === user.role.id));
  const roleOptions =
    assignable.length > 0 || !user
      ? assignable.map((r) => ({ value: r.id, label: r.name }))
      : [{ value: user.role.id, label: user.role.name }];
  const selectedRole = roles.find((r) => r.id === values.roleId);
  const roleIsGlobal = selectedRole
    ? selectedRole.isGlobal
    : Boolean(user && user.role.code === 'SUPER_ADMIN');

  const fail = (error) => {
    const apiError = getApiError(error);
    setErrors(apiError.fieldErrors);
    dispatch(pushToast('error', errorMessage(t, apiError)));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateUser(values, { isNew, roleIsGlobal });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    if (isNew) {
      const result = await createUser(toUserCreatePayload(values, { roleIsGlobal }));
      if (result.error) return fail(result.error);
      dispatch(pushToast('success', t('users.toasts.created')));
      return onClose();
    }
    const body = buildUserUpdate(user, values, { roleIsGlobal });
    if (Object.keys(body).length === 0)
      return dispatch(pushToast('success', t('common.noChanges')));
    const result = await updateUser({ id: user.id, ...body });
    if (result.error) return fail(result.error);
    return dispatch(pushToast('success', t('users.toasts.updated')));
  };

  const onResetPassword = async () => {
    const issue = passwordIssue(newPassword);
    if (issue) return setErrors({ newPassword: t(issue) });
    setErrors({});
    const result = await resetPassword({ id: user.id, password: newPassword });
    if (result.error) return fail(result.error);
    setNewPassword('');
    return dispatch(pushToast('success', t('users.toasts.passwordReset')));
  };

  const title = isNew
    ? t('users.drawer.createTitle')
    : t('users.drawer.editTitle', { name: user.fullName });
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <Drawer open title={title} onClose={onClose}>
      <div className="space-y-8">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {disabled && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
          {isSelf && (
            <p className="rounded-md border border-line bg-canvas px-3 py-2 text-sm text-subtle">
              {t('users.drawer.selfNote')}
            </p>
          )}

          <h3 className="text-sm font-semibold text-ink">{t('users.drawer.account')}</h3>
          <FormField id="user-email" label={t('users.fields.email')} error={errors.email} required>
            <input
              id="user-email"
              type="email"
              dir="ltr"
              disabled={disabled || !isNew}
              value={values.email}
              onChange={set('email')}
              aria-invalid={Boolean(errors.email)}
              className={inputClass}
            />
          </FormField>
          <FormField
            id="user-name"
            label={t('users.fields.fullName')}
            error={errors.fullName}
            required
          >
            <input
              id="user-name"
              disabled={disabled}
              value={values.fullName}
              onChange={set('fullName')}
              aria-invalid={Boolean(errors.fullName)}
              className={inputClass}
            />
          </FormField>
          <SelectField
            id="user-locale"
            label={t('users.fields.locale')}
            value={values.locale}
            disabled={disabled}
            onChange={(v) => setValues((s) => ({ ...s, locale: v }))}
            options={LOCALE_CODES.map((c) => ({ value: c, label: t(`users.locales.${c}`) }))}
          />
          {isNew && (
            <FormField
              id="user-password"
              label={t('users.fields.password')}
              error={errors.password}
              hint={t('users.drawer.passwordHint')}
              required
            >
              <input
                id="user-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={values.password}
                onChange={set('password')}
                aria-invalid={Boolean(errors.password)}
                className={inputClass}
              />
            </FormField>
          )}

          <h3 className="pt-2 text-sm font-semibold text-ink">{t('users.drawer.access')}</h3>
          <SelectField
            id="user-role"
            label={t('users.fields.role')}
            value={values.roleId}
            disabled={lockPrivileged || roleOptions.length === 0}
            onChange={(v) => setValues((s) => ({ ...s, roleId: v }))}
            options={roleOptions}
            placeholder={t('common.select')}
            error={errors.roleId}
            required
          />
          {roleIsGlobal ? (
            <p className="text-sm text-subtle">{t('users.drawer.globalAccess')}</p>
          ) : (
            <FormField id="user-scopes" label={t('users.drawer.scopes')} error={undefined}>
              <ScopesEditor
                value={values.scopes}
                onChange={(scopes) => setValues((s) => ({ ...s, scopes }))}
                countries={countries.items}
                locations={locations.items}
                disabled={lockPrivileged}
                error={errors.scopes}
              />
            </FormField>
          )}
          {!isNew && (
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                disabled={lockPrivileged}
                checked={values.isActive}
                onChange={(e) => setValues((v) => ({ ...v, isActive: e.target.checked }))}
              />
              {t('users.fields.isActive')}
            </label>
          )}

          {canWrite && (
            <div className="flex gap-2">
              <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
                {isNew ? t('common.create') : t('common.save')}
              </Button>
              <Button variant="secondary" onClick={onClose}>
                {t('common.cancel')}
              </Button>
            </div>
          )}
        </form>

        {!isNew && canWrite && !isSelf && (
          <section className="space-y-3 border-t border-line pt-6">
            <h3 className="text-sm font-semibold text-ink">{t('users.drawer.resetTitle')}</h3>
            <p className="text-sm text-subtle">{t('users.drawer.resetHint')}</p>
            <FormField
              id="user-new-password"
              label={t('users.fields.newPassword')}
              error={errors.newPassword}
            >
              <input
                id="user-new-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={Boolean(errors.newPassword)}
                className={inputClass}
              />
            </FormField>
            <Button variant="secondary" loading={resetState.isLoading} onClick={onResetPassword}>
              {t('users.drawer.resetPassword')}
            </Button>
          </section>
        )}
      </div>
    </Drawer>
  );
}
