import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ErrorState from '../../../components/ErrorState';
import FormField, { inputClass } from '../../../components/FormField';
import PageHeader from '../../../components/PageHeader';
import Spinner from '../../../components/Spinner';
import Tabs from '../../../components/Tabs';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { pushToast } from '../../ui/uiSlice';
import { useListTemplatesQuery, usePreviewTemplateMutation, useSaveTemplateMutation } from '../api';

const LOCALES = ['en', 'ar', 'tr'];

function Editor({ template, locale, canWrite }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const entry = template.locales.find((l) => l.locale === locale);
  const initial = useMemo(() => ({ ...entry.defaults, ...entry.overrides }), [entry]);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [preview, { data: shown, error: previewError }] = usePreviewTemplateMutation();
  const [save, { isLoading: saving }] = useSaveTemplateMutation();
  const debounced = useDebouncedValue(values, 400);

  useEffect(() => setValues(initial), [initial]);
  useEffect(() => {
    preview({ key: template.key, locale, fields: debounced });
  }, [preview, template.key, locale, debounced]);

  const submit = async (fields) => {
    const result = await save({ key: template.key, locale, fields });
    if (result.error) {
      const apiError = getApiError(result.error);
      setErrors(
        Object.fromEntries(
          Object.entries(apiError.fieldErrors).map(([k, v]) => [k.replace('fields.', ''), v]),
        ),
      );
      dispatch(pushToast('error', errorMessage(t, apiError)));
      return;
    }
    setErrors({});
    dispatch(pushToast('success', t('notifications.saved')));
  };

  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit(values);
        }}
        className="space-y-3 rounded-lg border border-line/60 bg-surface p-5 shadow-card"
      >
        {template.fields.map((f) => (
          <FormField
            key={f.name}
            id={`tpl-${f.name}`}
            label={t(`notifications.fields.${f.name}`)}
            hint={
              f.placeholders.length
                ? t('notifications.placeholders', {
                    list: f.placeholders.map((p) => `{{${p}}}`).join(' '),
                  })
                : undefined
            }
            error={errors[f.name]}
          >
            {f.max > 300 ? (
              <textarea
                id={`tpl-${f.name}`}
                dir={dir}
                rows={f.max > 1000 ? 6 : 3}
                maxLength={f.max}
                value={values[f.name]}
                disabled={!canWrite}
                onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))}
                className={inputClass}
              />
            ) : (
              <input
                id={`tpl-${f.name}`}
                dir={dir}
                maxLength={f.max}
                value={values[f.name]}
                disabled={!canWrite}
                onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))}
                className={inputClass}
              />
            )}
          </FormField>
        ))}
        {canWrite && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={saving}>
              {t('common.save')}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setValues(entry.defaults);
                submit(entry.defaults);
              }}
            >
              {t('notifications.reset')}
            </Button>
          </div>
        )}
      </form>
      <section
        aria-label={t('notifications.preview')}
        className="space-y-2 rounded-lg border border-line/60 bg-surface p-5 shadow-card"
      >
        <h2 className="text-sm font-bold text-ink">{t('notifications.preview')}</h2>
        {previewError ? (
          <p className="text-sm text-danger">{errorMessage(t, getApiError(previewError))}</p>
        ) : shown ? (
          <>
            <p className="text-sm">
              <span className="text-subtle">{t('notifications.subject')}: </span>
              <span dir={dir}>{shown.subject}</span>
            </p>
            <iframe
              title={t('notifications.preview')}
              sandbox=""
              srcDoc={shown.html}
              className="h-96 w-full rounded-md border border-line bg-white"
            />
          </>
        ) : (
          <Spinner />
        )}
      </section>
    </div>
  );
}

export default function NotificationsPage() {
  const { t } = useTranslation();
  const canWrite = useCan('settings:write');
  const { data, error, isLoading, refetch } = useListTemplatesQuery();
  const [key, setKey] = useState('order_confirmation');
  const [locale, setLocale] = useState('en');

  const header = (
    <PageHeader title={t('notifications.title')} subtitle={t('notifications.subtitle')} />
  );
  if (isLoading) return <Spinner />;
  if (error)
    return (
      <div className="space-y-4">
        {header}
        <ErrorState message={errorMessage(t, getApiError(error))} onRetry={refetch} />
      </div>
    );
  const template = data.find((x) => x.key === key);
  const edited = (k, l) =>
    Object.keys(data.find((x) => x.key === k).locales.find((x) => x.locale === l).overrides)
      .length > 0;

  return (
    <div className="space-y-4">
      {header}
      <Tabs
        label={t('notifications.templateLabel')}
        value={key}
        onChange={setKey}
        tabs={data.map((x) => ({ key: x.key, label: t(`notifications.templates.${x.key}`) }))}
      />
      <Tabs
        label={t('notifications.languageLabel')}
        value={locale}
        onChange={setLocale}
        tabs={LOCALES.map((l) => ({
          key: l,
          label: `${t(`notifications.languages.${l}`)}${edited(key, l) ? ' •' : ''}`,
        }))}
      />
      {!canWrite && <p className="text-sm text-subtle">{t('common.readOnly')}</p>}
      <Editor key={`${key}-${locale}`} template={template} locale={locale} canWrite={canWrite} />
    </div>
  );
}
