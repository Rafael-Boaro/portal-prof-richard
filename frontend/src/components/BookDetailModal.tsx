import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { portalApi } from '../services/api';
import type { BookNeighbor, PostItem } from '../types/portal';
import { getBookCanonicalPath } from '../utils/bookStore';
import { BookShowcasePanel } from './BookShowcasePanel';

interface BookDetailModalProps {
  book: PostItem | null;
  booksList?: PostItem[];
  onSelectBook?: (book: PostItem) => void;
  onClose: () => void;
  trackingOrigin?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  booksList = [],
  onSelectBook,
  onClose,
  trackingOrigin = 'modal-livro',
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const lastTrackedBookIdRef = useRef<number | null>(null);
  const isOpen = Boolean(book);

  // Registra abertura do livro no painel modal (anônimo, sem bloquear UX)
  useEffect(() => {
    if (!book) {
      lastTrackedBookIdRef.current = null;
      return;
    }
    if (lastTrackedBookIdRef.current !== book.id) {
      lastTrackedBookIdRef.current = book.id;
      portalApi.trackBookOpen(book.id, trackingOrigin);
    }
  }, [book, trackingOrigin]);

  // Salva o foco de origem ao abrir e restaura ao fechar
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  // Esc para fechar + Focus Trap completo (Tab / Shift+Tab)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !dialogRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { anterior, proximo } = useMemo<{
    anterior: BookNeighbor | null;
    proximo: BookNeighbor | null;
  }>(() => {
    if (!book || booksList.length < 2) {
      return { anterior: null, proximo: null };
    }
    const idx = booksList.findIndex((b) => b.slug === book.slug);
    if (idx < 0) return { anterior: null, proximo: null };

    const prevItem = idx > 0 ? booksList[idx - 1] : null;
    const nextItem = idx < booksList.length - 1 ? booksList[idx + 1] : null;

    return {
      anterior: prevItem
        ? { id: prevItem.id, titulo: prevItem.titulo, slug: prevItem.slug, imagem_url: prevItem.imagem_url }
        : null,
      proximo: nextItem
        ? { id: nextItem.id, titulo: nextItem.titulo, slug: nextItem.slug, imagem_url: nextItem.imagem_url }
        : null,
    };
  }, [book, booksList]);

  if (!book) return null;

  const handleNeighbor = (slug: string) => {
    const target = booksList.find((b) => b.slug === slug);
    if (target && onSelectBook) {
      onSelectBook(target);
      dialogRef.current?.querySelector('[data-modal-scroll]')?.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A1628]/80 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div
        ref={dialogRef}
        className="bg-brand-ivory dark:bg-brand-slate w-full sm:max-w-4xl h-[94dvh] sm:h-auto sm:max-h-[92dvh] rounded-t-3xl sm:rounded-3xl border-t sm:border border-brand-border dark:border-[#2C4568] shadow-2xl overflow-hidden flex flex-col motion-safe:animate-[fadeIn_160ms_ease-out]"
      >
        {/* Barra superior do bottom sheet (mobile) e cabeçalho discreto (desktop) */}
        <div className="px-5 sm:px-7 py-3.5 border-b border-brand-border dark:border-[#2C4568] bg-brand-paper/90 dark:bg-brand-ink/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="sm:hidden w-8 h-1 rounded-full bg-brand-border dark:bg-[#2C4568]"
            />
            <Link
              to={getBookCanonicalPath(book.slug)}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-royal dark:text-brand-goldBright hover:underline truncate"
            >
              <span>Abrir página própria deste livro</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -my-1 -mr-2 rounded-full bg-brand-paperDim dark:bg-brand-slate text-brand-navy dark:text-brand-paper hover:bg-brand-gold hover:text-brand-navy transition-colors border border-brand-border dark:border-[#2C4568] flex items-center justify-center shrink-0"
            aria-label="Fechar detalhes do livro"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div data-modal-scroll className="overflow-y-auto p-5 sm:p-8 flex-1">
          <BookShowcasePanel
            book={book}
            anterior={onSelectBook ? anterior : null}
            proximo={onSelectBook ? proximo : null}
            onNavigateNeighbor={onSelectBook ? handleNeighbor : undefined}
            trackingOrigin={trackingOrigin}
          />
        </div>
      </div>
    </div>
  );
};
