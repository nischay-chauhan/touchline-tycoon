import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

export interface Toast {
  id: number;
  tone: 'info' | 'success' | 'error' | 'warn';
  message: string;
}

const TOAST_ICON = {
  info: Info,
  success: CircleCheck,
  error: CircleAlert,
  warn: TriangleAlert,
} as const;

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = TOAST_ICON[toast.tone];
        return (
          <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
            <Icon aria-hidden="true" />
            <span>{toast.message}</span>
            <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
              <X aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
