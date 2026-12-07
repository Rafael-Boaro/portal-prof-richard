import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ExternalLink, Eye, ShoppingBag, Sparkles } from 'lucide-react';
import { portalApi } from '../services/api';
import type { PostItem } from '../types/portal';
import { getBookPrimaryTag, getPrimaryPurchaseLink } from '../utils/bookStore';
import { BookCoverImage } from './BookCoverImage';

interface RecommendedBooksBannerProps {
  books: PostItem[];
  heading?: string;
  subtitle?: string;
  onSelectBook: (book: PostItem) => void;
  trackingOrigin: string;
}

export const RecommendedBooksBanner: React.FC<RecommendedBooksBannerProps> = ({
  books,
  heading = 'Livro recomendado para aprofundar seus estudos',
  subtitle = 'Questões resolvidas passo a passo e teoria estruturada pelo Prof. Me. Richard.',
  onSelectBook,
  trackingOrigin,
}) => {
  if (!books || books.length === 0) return null;

  const displayed = books.slice(0, 2);

  return (
    <aside
      aria-label="Livros recomendados"
      className="rounded-3xl bg-gradient-to-br from-brand-navy via-[#183154] to-brand-slate text-brand-paper border border-brand-gold/40 p-4 sm:p-6 shadow-editorial"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-goldBright">
            <Sparkles className="w-3.5 h-3.5" />
            Livro Recomendado
          </span>
          <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-paper mt-0.5">
            {heading}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-brand-blueMuted mt-0.5">{subtitle}</p>
          )}
        </div>
        <Link
          to="/livros"
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-goldBright hover:underline shrink-0"
        >
          <span>Ver todos os livros</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className={`grid gap-4 ${displayed.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {displayed.map((book) => {
          const tag = getBookPrimaryTag(book);
          const primaryLink = getPrimaryPurchaseLink(book);
          const ctaText =
            primaryLink?.kind === 'amazon'
              ? 'Comprar na Amazon'
              : primaryLink
                ? 'Comprar'
                : 'Ver obra';

          return (
            <div
              key={book.id}
              className="rounded-2xl bg-[#10223C]/90 border border-[#2C4870] hover:border-brand-gold/70 p-3.5 sm:p-4 flex gap-3 sm:gap-4 items-start transition-colors min-w-0"
            >
              <button
                type="button"
                onClick={() => onSelectBook(book)}
                aria-label={`Ver detalhes do livro ${book.titulo}`}
                className="w-16 sm:w-24 shrink-0 rounded-xl overflow-hidden border border-white/15 shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
              >
                <BookCoverImage
                  src={book.imagem_url}
                  alt={`Capa de ${book.titulo}`}
                  sizes="96px"
                />
              </button>

              <div className="flex-1 min-w-0 flex flex-col">
                {tag && (
                  <span className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-gold/20 text-brand-goldBright border border-brand-gold/30 mb-1.5">
                    <BookOpen className="w-2.5 h-2.5" />
                    {tag}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="text-left font-serif font-bold text-sm sm:text-base text-brand-paper hover:text-brand-goldBright leading-snug line-clamp-2 transition-colors"
                >
                  {book.titulo}
                </button>

                {book.descricao && (
                  <p className="text-xs text-brand-blueMuted mt-1 line-clamp-2 leading-relaxed">
                    {book.descricao}
                  </p>
                )}

                <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                  {primaryLink ? (
                    <>
                      <a
                        href={primaryLink.url}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() =>
                          portalApi.trackPurchaseClick(
                            book.id,
                            primaryLink.store,
                            trackingOrigin
                          )
                        }
                        className="min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs transition-colors shadow-sm"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{ctaText}</span>
                        <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#35547F] hover:border-brand-goldBright text-xs font-semibold text-brand-paper transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-brand-goldBright shrink-0" />
                        <span>Detalhes</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>Ver detalhes</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
