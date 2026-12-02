import { useTranslation } from 'react-i18next';
import { formatDateTime } from '../../../utils/format';

export default function ReservationWindow({ reservation, timeZone }) {
  const { t, i18n } = useTranslation();
  const at = (v) => formatDateTime(v, `${i18n.language}-u-nu-latn`, timeZone);
  return (
    <p className="rounded-lg bg-surface px-4 py-3 text-sm text-ink shadow-card">
      <span className="block text-xs text-subtle">{t('store.reserve.window')}</span>
      <span className="font-semibold">
        {at(reservation.pickupAt)} – {at(reservation.windowEndsAt)}
      </span>
    </p>
  );
}
