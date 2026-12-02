import { useTranslation } from 'react-i18next';

// Phase 10e: the storefront's signature element. The box the shopper opens, drawn as a locker door:
// lacquered green, vents at the top, the number in brass, a handle at the side.
export default function BoxTile({ code, size = 'lg', caption }) {
  const { t } = useTranslation();
  const big = size === 'lg';
  return (
    <figure
      className={`relative inline-flex flex-col justify-between rounded-md bg-locker text-brass shadow-lg ${
        big ? 'h-40 w-32 p-4' : 'h-20 w-16 p-2'
      }`}
      aria-label={t('store.box.label', { code })}
    >
      <span aria-hidden="true" className="flex flex-col gap-1">
        {[0, 1, 2].map((i) => (
          <i key={i} className={`block rounded-full bg-white/15 ${big ? 'h-1' : 'h-0.5'}`} />
        ))}
      </span>
      <span
        className={`ltr-text block text-center font-extrabold tracking-tight ${big ? 'text-3xl' : 'text-base'}`}
      >
        {code}
      </span>
      <i
        aria-hidden="true"
        className={`absolute end-2 top-1/2 -translate-y-1/2 rounded-full bg-brass/80 ${big ? 'h-8 w-1.5' : 'h-4 w-1'}`}
      />
      {caption && (
        <figcaption className={`text-center text-white/70 ${big ? 'text-xs' : 'text-[10px]'}`}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
