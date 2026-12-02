import { useState } from 'react';
import { Camera } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cleanCode } from '../staffRules';
import QrScanner from './QrScanner';
import StaffButton from './StaffButton';

export default function CodeEntry({ onSubmit, disabled = false, placeholder, inputLabel }) {
  const { t } = useTranslation();
  const [camera, setCamera] = useState(false);
  const [text, setText] = useState('');

  const send = (value) => {
    const code = cleanCode(value);
    if (!code) return;
    setCamera(false);
    setText('');
    onSubmit(code);
  };

  if (camera) {
    return <QrScanner onScan={send} onClose={() => setCamera(false)} />;
  }
  return (
    <div className="space-y-3">
      <StaffButton onClick={() => setCamera(true)} disabled={disabled}>
        <Camera size={22} aria-hidden="true" />
        {t('refillApp.scan.camera')}
      </StaffButton>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="space-y-2"
        noValidate
      >
        <label htmlFor="code-entry" className="block text-sm text-subtle">
          {inputLabel || t('refillApp.scan.type')}
        </label>
        <div className="flex gap-2">
          <input
            id="code-entry"
            dir="ltr"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={text}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => setText(e.target.value)}
            className="min-h-14 w-full rounded-xl border border-line bg-surface px-4 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
          <button
            type="submit"
            disabled={disabled || !cleanCode(text)}
            className="min-h-14 shrink-0 rounded-xl border border-line bg-surface px-5 text-base font-semibold text-ink disabled:opacity-50"
          >
            {t('refillApp.scan.send')}
          </button>
        </div>
      </form>
    </div>
  );
}
