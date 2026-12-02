import { useEffect, useRef, useState } from 'react';
import { Check, Copy, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';

function CopyRow({ label, value }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-subtle">{label}</p>
      <div className="flex gap-2">
        <input
          readOnly
          dir="ltr"
          aria-label={label}
          value={value}
          onFocus={(e) => e.target.select()}
          className="w-full rounded-md border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink"
        />
        <Button
          variant="secondary"
          onClick={copy}
          aria-label={`${t('machines.secret.copy')}: ${label}`}
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}

export default function SecretDialog({ deviceId, deviceCode, secret, onClose }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (ref.current) ref.current.focus();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-label={t('machines.secret.title', { code: deviceCode })}
        tabIndex={-1}
        className="relative w-full max-w-md space-y-4 rounded-lg border border-line bg-surface p-5 shadow-xl outline-none"
      >
        <h2 className="text-base font-semibold text-ink">
          {t('machines.secret.title', { code: deviceCode })}
        </h2>
        <p className="flex gap-2 rounded-md bg-warn/15 p-3 text-sm text-warn">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('machines.secret.warning')}
        </p>
        <CopyRow label={t('machines.secret.deviceId')} value={deviceId} />
        <CopyRow label={t('machines.secret.secret')} value={secret} />
        <div className="flex justify-end">
          <Button onClick={() => closeRef.current()}>{t('machines.secret.done')}</Button>
        </div>
      </div>
    </div>
  );
}
