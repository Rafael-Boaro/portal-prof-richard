import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Download, Eye } from 'lucide-react';
import { formatBytes } from './PdfPreviewModal';
import type { AttachmentItem } from '../types/portal';

interface MaterialColumnProps {
  title: string;
  icon: React.ReactNode;
  emptyText: string;
  items: AttachmentItem[];
  studiedIds: Set<number>;
  onToggleStudied: (id: number) => void;
  onPreview: (item: AttachmentItem) => void;
  onDownload: (item: AttachmentItem) => void;
}

export const MaterialColumn: React.FC<MaterialColumnProps> = ({
  title,
  icon,
  emptyText,
  items,
  studiedIds,
  onToggleStudied,
  onPreview,
  onDownload,
}) => (
  <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-4 sm:p-5 shadow-sm min-w-0">
    <h3 className="font-semibold text-base text-brand-navy dark:text-brand-paper flex items-center gap-2 mb-4">
      {icon}
      {title}
      <span className="ml-auto text-xs font-mono text-[#6A7385] dark:text-brand-blueMuted">
        {items.length}
      </span>
    </h3>

    {items.length === 0 ? (
      <p className="text-sm text-[#6A7385] dark:text-brand-blueMuted italic py-4">{emptyText}</p>
    ) : (
      <ul className="space-y-3">
        {items.map((item) => {
          const isStudied = studiedIds.has(item.id);
          return (
            <li
              key={item.id}
              className={`rounded-xl border p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isStudied
                  ? 'bg-brand-sageSoft dark:bg-brand-ink border-brand-teal/40'
                  : 'bg-brand-paper dark:bg-brand-ink border-brand-border dark:border-[#2C4568]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleStudied(item.id)}
                  className="mt-0.5 text-[#7A8494] hover:text-brand-teal transition-colors shrink-0"
                  title={isStudied ? 'Desmarcar como estudado' : 'Marcar como estudado'}
                  aria-label={
                    isStudied
                      ? `Desmarcar ${item.nome} como estudado`
                      : `Marcar ${item.nome} como estudado`
                  }
                >
                  {isStudied ? (
                    <CheckCircle2 className="w-5 h-5 text-brand-teal dark:text-[#8EC9B1]" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/materiais/${encodeURIComponent(item.slug)}`}
                    className="font-semibold text-sm text-brand-navy dark:text-brand-paper hover:text-brand-royal dark:hover:text-brand-goldBright hover:underline leading-snug block break-words"
                  >
                    {item.nome}
                  </Link>
                  {item.descricao && item.descricao !== item.nome && (
                    <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted mt-0.5 line-clamp-1 break-words">
                      {item.descricao}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1.5 text-[11px] text-[#6A7385] dark:text-[#9DB3CF] font-mono">
                    <span>{formatBytes(item.tamanho)}</span>
                    <span>&bull;</span>
                    <span>{item.downloads} downloads</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onPreview(item)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate text-brand-navy dark:text-brand-paper hover:border-brand-royal transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  Visualizar
                </button>
                <a
                  href={item.download_url}
                  onClick={() => onDownload(item)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-gold hover:bg-brand-goldBright text-brand-navy transition-colors"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  Baixar
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);
