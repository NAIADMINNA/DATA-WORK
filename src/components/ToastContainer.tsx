import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (!toasts.length) return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2.5 px-4 py-3 rounded-lg border shadow-md bg-white text-sm ${
            t.type === 'error'
              ? 'border-rose-200 text-rose-800'
              : t.type === 'info'
              ? 'border-sky-200 text-sky-900'
              : 'border-emerald-200 text-emerald-900'
          }`}
        >
          {t.type === 'error' ? (
            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : t.type === 'info' ? (
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 text-xs leading-relaxed font-medium">
            {t.message}
          </span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="ปิดการแจ้งเตือน"
            className="text-stone-400 hover:text-stone-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
