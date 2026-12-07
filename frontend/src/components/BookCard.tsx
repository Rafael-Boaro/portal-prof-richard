import React from 'react';
import { ExternalLink, Eye, ShoppingBag, Sparkles } from 'lucide-react';
import { portalApi } from '../services/api';
import type { PostItem } from '../types/portal';
import {
  getBookPrimaryTag,
  getBookPurchaseLinks,
  getPrimaryPurchaseLink,
} from '../utils/bookStore';
import { BookCoverImage } from './BookCoverImage';

interface BookCardProps {
  book: PostItem;
  onSelect: (book: PostItem) => void;
  trackingOrigin?: string;
  priorityCover?: boolean;
  compact?: boolean;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onSelect,
  trackingOrigin = 'card-vitrine',
  priorityCover = false,
  compact = false,
}) => {
  const tag = getBookPrimaryTag(book);
  const purchaseLinks = getBookPurchaseLinks(book);
  const primaryLink = getPrimaryPurchaseLink(book);
  const extraStoresCount = Math.max(0, purchaseLinks.length - 1);

  const primaryButtonText =
    primaryLink?.kind === 'amazon' ? 'Comprar na Amazon' : primaryLink ? 'Comprar' : 'Ver livro';

  return (
    <article className="group flex flex-col h-full rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] overflow-hidden shadow-sm hover:shadow-editorial hover:border-brand-gold dark:hover:border-brand-goldBright motion-safe:hover:-translate-y-1 transition-all duration-300">
      <button
        type="button"
        onClick={() => onSelect(book)}
        className="flex flex-col flex-1 text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-gold"
        aria-label={`Ver detalhes do livro ${book.titulo}`}
      >
        <div className="relative w-full p-3 sm:p-4 pb-0 bg-gradient-to-b from-brand-paperDim/80 to-transparent dark:from-brand-ink/70">
          <div className="rounded-xl overflow-hidden shadow-[0_12px_24px_-10px_rgba(14,30,54,0.45)] border border-black/10 dark:border-white/10 motion-safe:group-hover:-rotate-[0.8deg] motion-safe:group-hover:scale-[1.02] motion-safe:transition-transform motion-safe:duration-300">
            <BookCoverImage
              src={book.imagem_url}
              alt={book.imagem_alt || `Capa do livro ${book.titulo}`}
              priority={priorityCover}
              sizes={
                compact
                  ? '(max-width: 640px) 62vw, (max-width: 1024px) 32vw, 230px'
                  : '(max-width: 640px) 72vw, (max-width: 1024px) 45vw, 260px'
              }
            />
          </div>

          <div className="absolute top-4 left-4 right-4 sm:top-5 sm:left-5 sm:right-5 z-20 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
            {tag ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-brand-navy/95 text-brand-paper border border-brand-gold/45 shadow-sm backdrop-blur-sm truncate max-w-full">
                {tag}
              </span>
            ) : (
              <span />
            )}

            {book.destaque && (
              <span
                title="Obra em destaque"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-brand-gold text-brand-navy shadow-sm shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                Destaque
              </span>
            )}
          </div>
        </div>

        <div className="px-3.5 sm:px-4 pt-3.5 pb-3 flex flex-col flex-1 w-full min-w-0">
          <h3 className="font-serif font-bold text-[15px] sm:text-base text-brand-navy dark:text-brand-paper leading-snug line-clamp-2 break-words group-hover:text-brand-royal dark:group-hover:text-brand-goldBright transition-colors">
            {book.titulo}
          </h3>
          {book.descricao && (
            <p className="mt-1.5 text-xs text-[#4C5667] dark:text-[#C5D1E0] leading-relaxed line-clamp-1 break-words">
              {book.descricao}
            </p>
          )}
        </div>
      </button>

      <div className="px-3.5 sm:px-4 pb-4 pt-2 mt-auto flex items-center gap-2 min-w-0">
        {primaryLink ? (
          <>
            <a
              href={primaryLink.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() =>
                portalApi.trackPurchaseClick(book.id, primaryLink.store, trackingOrigin)
              }
              className="min-h-[44px] min-w-0 flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs shadow-sm transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{primaryButtonText}</span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
            </a>
            <button
              type="button"
              onClick={() => onSelect(book)}
              aria-label={`Abrir painel completo do livro ${book.titulo}`}
              title={
                extraStoresCount > 0
                  ? `Ver sinopse e mais ${extraStoresCount} loja(s)`
                  : 'Ver capa ampliada e sinopse completa'
              }
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-royal dark:hover:border-brand-goldBright text-xs font-bold text-brand-navy dark:text-brand-paper inline-flex items-center justify-center gap-1 transition-colors shrink-0"
            >
              <Eye className="w-3.5 h-3.5 text-brand-royal dark:text-brand-goldBright" />
              <span className="sr-only sm:not-sr-only">
                {extraStoresCount > 0 ? `+${extraStoresCount}` : 'Ver'}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(book)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-gold/60 bg-brand-paper dark:bg-brand-ink hover:bg-brand-goldSoft dark:hover:bg-[#1E3659] text-xs font-bold text-brand-navy dark:text-brand-goldBright transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver detalhes da obra</span>
          </button>
        )}
      </div>
    </article>
  );
};
