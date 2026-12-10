import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const FeedbackOverlays: React.FC = () => {
  const { toasts, dismissToast, confirmDialog, closeConfirm } = useStore();

  return (
    <>
      {/* Toast Notification Stack */}
      <div
        className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none no-print"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-lg border bg-surface-container-lowest ${
              toast.type === 'error'
                ? 'border-error/40 text-error'
                : toast.type === 'success'
                ? 'border-secondary/40 text-on-surface'
                : 'border-outline-variant text-on-surface'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />}
            <p className="text-body-md font-medium flex-1">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-on-surface-variant hover:text-on-surface p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Dialog Modal */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-[80] bg-primary/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <h3 className="text-headline-sm text-on-surface">{confirmDialog.title}</h3>
            <p className="text-body-md text-on-surface-variant">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeConfirm}
                className="px-4 py-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container text-label-md transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm();
                  closeConfirm();
                }}
                className={`px-4 py-2 rounded-lg text-white text-label-md transition-colors ${
                  confirmDialog.danger
                    ? 'bg-error hover:bg-red-800'
                    : 'bg-secondary hover:bg-[#00553e]'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
