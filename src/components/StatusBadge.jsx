const TONES = {
  success: 'bg-ok/10 text-ok',
  neutral: 'bg-subtle/10 text-subtle',
  warning: 'bg-warn/10 text-warn',
  danger: 'bg-danger/10 text-danger',
};

export default function StatusBadge({ tone = 'neutral', children }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${TONES[tone]}`}
    >
      <i aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
