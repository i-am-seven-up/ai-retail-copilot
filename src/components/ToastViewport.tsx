import { useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { clsx } from 'clsx';
import { useDemo } from '../store/useDemo';
import type { ToastItem } from '../data/types';

const TONE_STYLES: Record<ToastItem['tone'], string> = {
  brand: 'border-brand/40 bg-brand-faint text-sidebar',
  success: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
  warning: 'border-warn bg-warn-bg text-warn-ink',
  danger: 'border-danger bg-danger-bg text-danger-ink',
  neutral: 'border-border bg-surface text-ink',
};

function ToastRow({ toast }: { toast: ToastItem }) {
  const dismiss = useDemo((s) => s.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dismiss(toast.id);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toast.id, dismiss]);

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning' || toast.tone === 'danger'
      ? AlertTriangle
      : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={clsx(
        'flex items-center gap-3 rounded-[10px] border px-4 py-3 shadow-lg max-w-md',
        TONE_STYLES[toast.tone]
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <p className="text-ui font-medium flex-1">{toast.message}</p>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => dismiss(toast.id)}
        className="rounded p-0.5 hover:bg-black/5 cursor-pointer shrink-0"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastViewport() {
  const toasts = useDemo((s) => s.toasts);
  const activeWorkspaceId = useDemo((s) => s.activeWorkspaceId);
  const visibleToasts = toasts.filter(
    (t) => !t.workspaceId || t.workspaceId === activeWorkspaceId
  );
  if (visibleToasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {visibleToasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastRow toast={t} />
        </div>
      ))}
    </div>
  );
}
