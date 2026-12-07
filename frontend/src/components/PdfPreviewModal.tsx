import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, ExternalLink, FileText, X } from 'lucide-react';
import { isOfflineDemoMode } from '../services/api';
import type { AttachmentItem } from '../types/portal';

interface PdfPreviewModalProps {
  attachment: AttachmentItem | null;
  onClose: () => void;
  onDownload?: (item: AttachmentItem) => void;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return 'PDF';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({ attachment, onClose, onDownload }) => {
  const [offlineNote, setOfflineNote] = useState(false);

  useEffect(() => {
    setOfflineNote(isOfflineDemoMode());
  }, [attachment]);

  useEffect(() => {
    if (!attachment) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [attachment, onClose]);

  if (!attachment) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1E36]/80 flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-modal-title"
    >
      <div className="bg-brand-ivory dark:bg-brand-slate w-full max-w-5xl h-[96dvh] sm:h-[88dvh] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-brand-border dark:border-[#2C4568] flex flex-col overflow-hidden">
        <div className="px-3.5 sm:px-6 py-3 border-b border-brand-border dark:border-[#2C4568] flex items-center justify-between gap-2 sm:gap-4 bg-brand-paperDim dark:bg-brand-navy">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-blueSoft dark:bg-brand-ink text-brand-royal dark:text-brand-goldBright flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="pdf-modal-title" className="font-semibold text-sm sm:text-base text-brand-navy dark:text-brand-paper truncate">
                {attachment.nome}
              </h2>
              <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted truncate">
                {attachment.categoria_nome || 'Material'}
                {attachment.categoria_serie ? ` • ${attachment.categoria_serie}º Ano` : ''}
                {` • ${formatBytes(attachment.tamanho)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={attachment.preview_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-brand-border dark:border-[#2C4568] text-brand-navy dark:text-brand-paper hover:bg-brand-paper dark:hover:bg-brand-ink transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Nova aba
            </a>
            <a
              href={attachment.download_url}
              onClick={() => onDownload?.(attachment)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-brand-gold hover:bg-brand-goldBright text-brand-navy whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                Baixar<span className="hidden sm:inline"> PDF</span>
              </span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5B6475] hover:text-brand-navy dark:text-brand-blueMuted dark:hover:text-white hover:bg-brand-paper dark:hover:bg-brand-ink transition-colors"
              aria-label="Fechar pré-visualização"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-brand-paper dark:bg-brand-ink relative">
          {offlineNote ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <FileText className="w-14 h-14 text-brand-gold mb-4" />
              <h3 className="font-serif text-xl font-semibold text-brand-navy dark:text-brand-paper mb-2">
                Visualização direta indisponível no modo offline
              </h3>
              <p className="text-sm text-[#4C5667] dark:text-brand-blueMuted max-w-md mb-6">
                O arquivo <span className="font-mono text-xs">{attachment.nome}</span> está armazenado com
                segurança em <code className="font-mono text-xs">storage/pdfs/</code> e é servido pelo
                controlador PHP <code className="font-mono text-xs">{attachment.download_url}</code> quando o
                servidor PHP está ativo.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-brand-navy text-brand-paper text-sm font-semibold"
              >
                Entendi
              </button>
            </div>
          ) : (
            <iframe
              title={`Pré-visualização de ${attachment.nome}`}
              src={attachment.preview_url}
              className="w-full h-full border-0"
            />
          )}
        </div>

        <div className="px-4 sm:px-6 py-2.5 bg-brand-navy text-brand-paper border-t border-brand-gold/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-brand-blueMuted">
            Quer questões resolvidas passo a passo para a Prova Paulista e vestibulares?
          </span>
          <Link
            to="/livros"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-bold text-brand-goldBright hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Conhecer livros do Prof. Richard →
          </Link>
        </div>
      </div>
    </div>
  );
};
