import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormField, { inputClass } from '../../../components/FormField';
import Tabs from '../../../components/Tabs';
import { LANGUAGES } from '../../../i18n';

export default function TranslationsEditor({ value, onChange, errors = {}, disabled }) {
  const { t } = useTranslation();
  const [active, setActive] = useState('en');
  const lang = LANGUAGES.find((l) => l.code === active);
  const set = (field) => (e) =>
    onChange({ ...value, [active]: { ...value[active], [field]: e.target.value } });

  return (
    <div className="space-y-3">
      <Tabs
        label={t('common.language')}
        value={active}
        onChange={setActive}
        tabs={LANGUAGES.map((l) => {
          const filled = Boolean(value[l.code].name.trim());
          return {
            key: l.code,
            label: (
              <>
                {l.label}
                {l.code === 'en' && (
                  <span className="ms-0.5 text-danger" aria-hidden="true">
                    *
                  </span>
                )}
                {l.code !== 'en' && !filled && (
                  <span className="ms-1 text-xs font-normal opacity-70">
                    ({t('common.optional')})
                  </span>
                )}
              </>
            ),
          };
        })}
      />
      <div
        role="tabpanel"
        id={`panel-${active}`}
        aria-labelledby={`tab-${active}`}
        className="space-y-3"
      >
        <FormField
          id={`prod-name-${active}`}
          label={t('products.fields.name')}
          error={errors[active]}
          required={active === 'en'}
        >
          <input
            id={`prod-name-${active}`}
            dir={lang.dir}
            lang={active}
            disabled={disabled}
            value={value[active].name}
            onChange={set('name')}
            aria-invalid={Boolean(errors[active])}
            className={inputClass}
          />
        </FormField>
        <FormField id={`prod-desc-${active}`} label={t('products.fields.description')}>
          <textarea
            id={`prod-desc-${active}`}
            rows={4}
            dir={lang.dir}
            lang={active}
            disabled={disabled}
            value={value[active].description}
            onChange={set('description')}
            className={inputClass}
          />
        </FormField>
      </div>
    </div>
  );
}
