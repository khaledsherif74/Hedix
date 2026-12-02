import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import { validateReason } from '../machineForm';

export default function ReasonDialog({
  title,
  message,
  confirmLabel,
  danger = false,
  needsReason = true,
  problems = [],
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const ref = useRef(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') cancelRef.current();
    };
    document.addEventListener('keydown', onKey);
    if (ref.current) ref.current.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const key = needsReason ? validateReason(reason) : null;
    setError(key ? t(key) : '');
    if (!key) onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} aria-hidden="true" />
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onSubmit={submit}
        noValidate
        className="relative w-full max-w-md space-y-3 rounded-lg border border-line bg-surface p-5 shadow-xl outline-none"
      >
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {message && <p className="text-sm text-subtle">{message}</p>}
        {needsReason && (
          <FormField id="reason-text" label={t('machines.reason.label')} error={error} required>
            <textarea
              id="reason-text"
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={Boolean(error)}
              className={inputClass}
            />
          </FormField>
        )}
        {problems.length > 0 && (
          <ul role="alert" className="list-disc space-y-1 ps-5 text-sm text-danger">
            {problems.map((p, i) => (
              <li key={i}>
                {typeof p === 'string'
                  ? p
                  : t(`machines.problems.${p.code}`, { defaultValue: p.message, slot: p.slotCode })}
              </li>
            ))}
          </ul>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
