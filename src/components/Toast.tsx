import {AlertCircle, CheckCircle2, X} from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({toast, onDismiss}: ToastProps) {
  if (!toast) return null;

  return (
    <div
      className="no-print fixed bottom-5 left-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-[#e2e7e5] bg-[#0e1b18] px-4 py-3 text-sm text-white shadow-[0_12px_30px_-8px_rgba(14,27,24,0.35)]"
      role="status"
      aria-live="polite"
    >
      {toast.tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d2b47d]" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
      )}
      <span className="flex-1 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-lg p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
        aria-label="إغلاق الإشعار"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
