import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, XCircle } from 'lucide-react';
import { dismissToast } from '../features/ui/uiSlice';

function Toast({ toast }) {
  const dispatch = useDispatch();
  useEffect(() => {
    const id = setTimeout(() => dispatch(dismissToast(toast.id)), 4000);
    return () => clearTimeout(id);
  }, [dispatch, toast.id]);

  const Icon = toast.type === 'error' ? XCircle : CheckCircle2;
  const tone = toast.type === 'error' ? 'text-danger' : 'text-ok';
  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className="flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink shadow-lg"
    >
      <Icon size={18} className={tone} aria-hidden="true" />
      {toast.message}
    </div>
  );
}

export default function Toaster() {
  const toasts = useSelector((s) => s.ui.toasts);
  return (
    <div className="pointer-events-none fixed bottom-4 end-4 z-50 flex flex-col gap-2 print:hidden">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} />
        </div>
      ))}
    </div>
  );
}
