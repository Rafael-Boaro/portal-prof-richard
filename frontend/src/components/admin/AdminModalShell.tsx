import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface AdminModalShellProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: React.ReactNode;
  subtitle?: string;
  headerBadge?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const AdminModalShell: React.FC<AdminModalShellProps> = ({
  open,
  onClose,
  titleId,
  title,
  subtitle,
  headerBadge,
  maxWidthClass = 'max-w-md',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`bg-slate-900 border border-slate-800 rounded-2xl ${maxWidthClass} w-full max-h-[88vh] overflow-y-auto p-6 space-y-4 shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {headerBadge}
            <h2 id={titleId} className="font-bold text-lg text-white flex items-center gap-2 break-words">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white shrink-0"
            aria-label="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
};
