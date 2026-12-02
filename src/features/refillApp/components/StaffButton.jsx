import Spinner from '../../../components/Spinner';

const VARIANTS = {
  primary: 'bg-brand text-brand-ink shadow-lg',
  secondary: 'border border-line bg-surface text-ink hover:bg-surface-2',
  danger: 'bg-danger text-white',
  ghost: 'text-brand',
};

export default function StaffButton({
  variant = 'primary',
  loading = false,
  disabled = false,
  children,
  ...rest
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]}`}
      {...rest}
    >
      {loading && <Spinner size={18} />}
      {children}
    </button>
  );
}
