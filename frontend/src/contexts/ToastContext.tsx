import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, variant: ToastVariant = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        className="fixed bottom-20 lg:bottom-5 inset-x-4 sm:inset-x-auto sm:right-5 z-[90] flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const Icon = t.variant === 'error' ? AlertCircle : t.variant === 'info' ? Info : CheckCircle2;
          const borderClass =
            t.variant === 'error'
              ? 'border-l-red-400'
              : t.variant === 'info'
                ? 'border-l-brand-goldBright'
                : 'border-l-emerald-400';
          const iconClass =
            t.variant === 'error'
              ? 'text-red-300'
              : t.variant === 'info'
                ? 'text-brand-goldBright'
                : 'text-emerald-300';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl bg-brand-navy text-brand-paper px-4 py-3.5 shadow-2xl border border-[#2C4568] border-l-4 ${borderClass}`}
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} />
              <p className="text-sm font-medium flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="text-brand-blueMuted hover:text-white transition-colors"
                aria-label="Fechar notificação"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
