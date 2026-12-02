import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import Splash from '../../../components/Splash';
import PageHeader from '../../../components/PageHeader';
import { inputClass } from '../../../components/FormField';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/format';
import { pushToast } from '../../ui/uiSlice';
import { useListSettingsQuery, useUpdateSettingMutation } from '../api';
import { isDirty, parseSetting, settingKind, toDraft } from '../settingsForm';

function SettingRow({ setting, canWrite }) {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const [draft, setDraft] = useState(toDraft(setting));
  const [error, setError] = useState('');
  const [updateSetting, { isLoading }] = useUpdateSettingMutation();
  const kind = settingKind(setting);
  const itemKey = setting.key.replaceAll('.', '_');

  const save = async () => {
    const parsed = parseSetting(setting, draft);
    if (parsed.error) return setError(t(parsed.error));
    setError('');
    const result = await updateSetting({ key: setting.key, value: parsed.value });
    if (result.error) {
      const apiError = getApiError(result.error);
      setError(apiError.fieldErrors.value || '');
      return dispatch(pushToast('error', errorMessage(t, apiError)));
    }
    return dispatch(pushToast('success', t('settings.toasts.saved')));
  };

  return (
    <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line/60 bg-surface p-4 shadow-card">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">
          {t(`settings.items.${itemKey}.label`, { defaultValue: setting.key })}
        </p>
        <p className="mt-1 text-sm text-subtle">
          {t(`settings.items.${itemKey}.description`, { defaultValue: setting.description })}
        </p>
        <p className="ltr-text mt-1 font-mono text-xs text-subtle">{setting.key}</p>
        <p className="mt-1 text-xs text-subtle">
          {t('settings.default', { value: String(setting.default) })}
          {setting.updatedAt
            ? ` · ${t('settings.updated', { when: formatDateTime(setting.updatedAt, i18n.language) })}`
            : ''}
        </p>
      </div>
      <div className="flex items-start gap-2">
        {kind === 'boolean' ? (
          <label className="flex items-center gap-2 pt-2 text-sm text-ink">
            <input
              type="checkbox"
              disabled={!canWrite}
              checked={Boolean(draft)}
              onChange={(e) => setDraft(e.target.checked)}
            />
            {draft ? t('settings.enabled') : t('settings.disabled')}
          </label>
        ) : (
          <div>
            <input
              type="number"
              dir="ltr"
              aria-label={setting.key}
              disabled={!canWrite}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-invalid={Boolean(error)}
              className={`${inputClass} w-28`}
            />
            {error && (
              <p role="alert" className="mt-1 text-xs text-danger">
                {error}
              </p>
            )}
          </div>
        )}
        {canWrite && (
          <Button loading={isLoading} disabled={!isDirty(setting, draft)} onClick={save}>
            {t('common.save')}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const canWrite = useCan('settings:write');
  const { data, error, isLoading, refetch } = useListSettingsQuery();

  return (
    <div className="space-y-4">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      {error ? (
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      ) : isLoading ? (
        <Splash />
      ) : !data || data.length === 0 ? (
        <EmptyState title={t('settings.empty')} />
      ) : (
        <div className="space-y-3">
          {data.map((s) => (
            <SettingRow key={`${s.key}:${s.updatedAt}`} setting={s} canWrite={canWrite} />
          ))}
        </div>
      )}
    </div>
  );
}
