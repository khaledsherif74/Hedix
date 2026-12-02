import { useTranslation } from 'react-i18next';
import { buildGrid } from '../../machines/machineRules';
import { SLOT_STATES } from '../refillRules';

const CELL = {
  EMPTY: 'border-dashed border-line bg-transparent',
  OCCUPIED: 'border-transparent bg-surface-2',
  TARGETED: 'border-transparent bg-warn/10',
  FAULTY: 'border-transparent bg-danger/10',
  DISABLED: 'border-line bg-surface-2 opacity-60',
};
const SWATCH = {
  EMPTY: 'border-dashed border-line',
  OCCUPIED: 'border-line bg-surface-2',
  TARGETED: 'border-warn/40 bg-warn/10',
  FAULTY: 'border-danger/40 bg-danger/10',
  DISABLED: 'border-line bg-surface-2 opacity-60',
};
const STATE_TEXT = {
  EMPTY: 'text-subtle',
  OCCUPIED: 'text-ok',
  TARGETED: 'text-warn',
  FAULTY: 'text-danger',
  DISABLED: 'text-subtle',
};

function Cell({ slot, onSelect }) {
  const { t } = useTranslation();
  const label = `${slot.code} · ${t(`refill.slotState.${slot.state}`)}${slot.unit ? ` · ${slot.unit.code}` : ''}`;
  const body = (
    <>
      <span className="ltr-text font-mono text-xs text-subtle">{slot.code}</span>
      {slot.unit && (
        <span
          className="max-w-full truncate text-[13px] font-semibold text-ink"
          title={slot.unit.productName || ''}
        >
          <span className="ltr-text font-mono">{slot.unit.code}</span>
          {slot.unit.productName ? ` · ${slot.unit.productName}` : ''}
        </span>
      )}
      <span
        data-state-label
        className={`mt-auto text-[11.5px] font-medium ${STATE_TEXT[slot.state]}`}
      >
        {t(`refill.slotState.${slot.state}`)}
      </span>
    </>
  );
  const cls = `flex min-h-24 w-full flex-col items-start gap-0.5 rounded-lg border px-3 py-2.5 text-start ${CELL[slot.state]}`;
  return onSelect ? (
    <button
      type="button"
      aria-label={label}
      onClick={() => onSelect(slot)}
      className={`${cls} focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50`}
    >
      {body}
    </button>
  ) : (
    <div aria-label={label} role="group" className={cls}>
      {body}
    </div>
  );
}

export default function SlotBoard({ slots, onSelect }) {
  const { t } = useTranslation();
  const grid = buildGrid(slots);
  return (
    <div className="space-y-3">
      <ul
        className="flex flex-wrap gap-3 text-xs text-subtle"
        aria-label={t('refill.board.legend')}
      >
        {SLOT_STATES.map((s) => (
          <li key={s} className="flex items-center gap-1">
            <span
              className={`inline-block h-3 w-3 rounded-sm border ${SWATCH[s]}`}
              aria-hidden="true"
            />
            {t(`refill.slotState.${s}`)}
          </li>
        ))}
      </ul>
      {grid.rows > 0 && (
        <div className="overflow-x-auto" dir="ltr">
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(6rem, 1fr))` }}
          >
            {grid.cells.flatMap((row, r) =>
              row.map((cell, c) =>
                cell ? (
                  <Cell key={cell.id} slot={cell} onSelect={onSelect} />
                ) : (
                  <div
                    key={`${r}-${c}`}
                    className="min-h-24 rounded-lg border border-dashed border-line"
                  />
                ),
              ),
            )}
          </div>
        </div>
      )}
      {grid.unplaced.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-subtle">{t('machines.slots.unplaced')}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {grid.unplaced.map((s) => (
              <Cell key={s.id} slot={s} onSelect={onSelect} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
