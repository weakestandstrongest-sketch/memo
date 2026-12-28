import { useEffect } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'info' | 'error';
  /** A button in the message, e.g. "undo". It stays a little longer then. */
  action?: { label: string; run: () => void };
}

interface ToastProps {
  toast: ToastMessage | null;
  onDone: () => void;
}

/** A short message at the bottom of the screen that disappears by itself. */
export function Toast({ toast, onDone }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDone, toast.tone === 'error' || toast.action ? 6000 : 2600);
    return () => window.clearTimeout(t);
  }, [toast, onDone]);

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="true">
      {toast && (
        <div key={toast.id} className={`toast ${toast.tone === 'error' ? 'is-error' : ''} ${toast.action ? 'has-action' : ''}`} role="status">
          {toast.text}
          {toast.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                toast.action!.run();
                onDone();
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
