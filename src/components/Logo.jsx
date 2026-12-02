// Hedix mark (10a): the Shopier store's round logo — a disc split by a cross with a four-point star.
export default function Logo({ size = 26, withName = false, name = 'Hedix', nameClassName = '' }) {
  return (
    <span className="inline-flex items-center gap-2 text-brand">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15.5" fill="currentColor" />
        <path d="M12 1.1v29.8M1.1 20h29.8" stroke="rgb(var(--c-brand-ink))" strokeWidth="1.6" />
        <path d="M12 14.5 17.5 20 12 25.5 6.5 20Z" fill="rgb(var(--c-brand-ink))" />
        <path
          d="M12 16.5Q12.6 19.4 15.5 20 12.6 20.6 12 23.5 11.4 20.6 8.5 20 11.4 19.4 12 16.5Z"
          fill="currentColor"
        />
      </svg>
      {withName && (
        <span className={`text-base font-bold tracking-tight text-ink ${nameClassName}`}>
          {name}
        </span>
      )}
    </span>
  );
}
