import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Drawer from '../../../components/Drawer';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import FormField, { inputClass } from '../../../components/FormField';
import { pushToast } from '../../ui/uiSlice';
import { selectUser } from '../../auth/authSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import {
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useListPermissionsQuery,
  useUpdateRoleMutation,
} from '../api';
import {
  buildRoleUpdate,
  canEditRole,
  emptyRole,
  groupPermissions,
  roleToValues,
  togglePermission,
  toRoleCreatePayload,
  validateRole,
} from '../roleForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function RoleDrawer({ mode, role, canWrite, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const actor = useSelector(selectUser);
  const isNew = mode === 'create';
  const editable = isNew ? canWrite : canEditRole(actor, role, canWrite);
  const held = new Set(actor ? actor.permissions : []);

  const { data: permissions = [] } = useListPermissionsQuery();
  const [values, setValues] = useState(role ? roleToValues(role) : emptyRole);
  const [errors, setErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [createRole, createState] = useCreateRoleMutation();
  const [updateRole, updateState] = useUpdateRoleMutation();
  const [deleteRole, deleteState] = useDeleteRoleMutation();

  const fail = (error) => {
    const apiError = getApiError(error);
    setErrors(apiError.fieldErrors);
    dispatch(pushToast('error', errorMessage(t, apiError)));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateRole(values, { isNew });
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;

    if (isNew) {
      const result = await createRole(toRoleCreatePayload(values));
      if (result.error) return fail(result.error);
      dispatch(pushToast('success', t('roles.toasts.created')));
      return onClose();
    }
    const body = buildRoleUpdate(role, values);
    if (Object.keys(body).length === 0)
      return dispatch(pushToast('success', t('common.noChanges')));
    const result = await updateRole({ id: role.id, ...body });
    if (result.error) return fail(result.error);
    return dispatch(pushToast('success', t('roles.toasts.updated')));
  };

  const onDelete = async () => {
    const result = await deleteRole(role.id);
    setConfirmDelete(false);
    if (result.error) return fail(result.error);
    dispatch(pushToast('success', t('roles.toasts.deleted')));
    return onClose();
  };

  const note =
    !isNew && !editable
      ? role.isGlobal
        ? t('roles.drawer.globalNote')
        : role.id === (actor && actor.role.id)
          ? t('roles.drawer.selfNote')
          : canWrite
            ? t('roles.drawer.heldNote')
            : t('common.readOnly')
      : '';
  const canDelete = editable && !isNew && !role.isSystem && role.userCount === 0;
  const title = isNew
    ? t('roles.drawer.createTitle')
    : t('roles.drawer.editTitle', { name: role.name });

  return (
    <Drawer open title={title} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {note && (
          <p className="rounded-md border border-line bg-canvas px-3 py-2 text-sm text-subtle">
            {note}
          </p>
        )}
        <FormField id="role-code" label={t('roles.fields.code')} error={errors.code} required>
          <input
            id="role-code"
            dir="ltr"
            disabled={!isNew || !editable}
            value={values.code}
            onChange={(e) => setValues((v) => ({ ...v, code: e.target.value.toUpperCase() }))}
            aria-invalid={Boolean(errors.code)}
            className={inputClass}
          />
        </FormField>
        <FormField id="role-name" label={t('roles.fields.name')} error={errors.name} required>
          <input
            id="role-name"
            disabled={!editable}
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>

        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-ink">
            {t('roles.drawer.permissions')}
          </legend>
          {errors.permissions && (
            <p role="alert" className="text-xs text-danger">
              {errors.permissions}
            </p>
          )}
          {groupPermissions(permissions).map((group) => (
            <div key={group.resource} className="rounded-md border border-line p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">
                {t(`roles.resources.${group.resource}`, { defaultValue: group.resource })}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {group.items.map((p) => (
                  <label
                    key={p.code}
                    className="flex items-center gap-1.5 text-sm text-ink"
                    title={p.description}
                  >
                    <input
                      type="checkbox"
                      disabled={!editable || !held.has(p.code)}
                      checked={values.permissions.includes(p.code)}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          permissions: togglePermission(v.permissions, p.code, e.target.checked),
                        }))
                      }
                    />
                    {t(`roles.actions.${p.action}`, { defaultValue: p.action })}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>

        {editable && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={createState.isLoading || updateState.isLoading}>
              {isNew ? t('common.create') : t('common.save')}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            {canDelete && (
              <Button variant="danger" className="ms-auto" onClick={() => setConfirmDelete(true)}>
                {t('common.delete')}
              </Button>
            )}
          </div>
        )}
      </form>
      <ConfirmDialog
        open={confirmDelete}
        title={t('roles.delete.title')}
        message={t('roles.delete.message', { name: role ? role.name : '' })}
        loading={deleteState.isLoading}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Drawer>
  );
}
