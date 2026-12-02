export default function Section({ title, action, children }) {
  return (
    <section className="space-y-3 rounded-lg border border-line/60 bg-surface p-5 shadow-card">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
