import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Layers,
  PlayCircle,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { portalApi } from '../services/api';
import type { BookNeighbor, PostItem } from '../types/portal';
import {
  buildExplicitStoreSearchUrl,
  extractYoutubeId,
  getBookCanonicalPath,
  getBookPurchaseLinks,
  getBookShareUrl,
  getBookVideoUrl,
  getBookWhatsAppShareUrl,
} from '../utils/bookStore';
import { BookCoverImage } from './BookCoverImage';
import { StoreBrandIcon } from './StoreBrandIcon';

interface BookShowcasePanelProps {
  book: PostItem;
  anterior?: BookNeighbor | null;
  proximo?: BookNeighbor | null;
  onNavigateNeighbor?: (slug: string) => void;
  showDedicatedPageLink?: boolean;
  onDedicatedPageClick?: () => void;
  trackingOrigin?: string;
}

export const BookShowcasePanel: React.FC<BookShowcasePanelProps> = ({
  book,
  anterior = null,
  proximo = null,
  onNavigateNeighbor,
  showDedicatedPageLink = false,
  onDedicatedPageClick,
  trackingOrigin = 'painel-livro',
}) => {
  const { notify } = useToast();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [showVideoEmbed, setShowVideoEmbed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setZoomOpen(false);
    setShowVideoEmbed(false);
    setCopied(false);
  }, [book.id]);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleEscZoom = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscZoom, true);
    return () => window.removeEventListener('keydown', handleEscZoom, true);
  }, [zoomOpen]);

  const purchaseLinks = getBookPurchaseLinks(book);
  const videoUrl = getBookVideoUrl(book);
  const youtubeId = extractYoutubeId(videoUrl);
  const canonicalPath = getBookCanonicalPath(book.slug);
  const whatsAppUrl = getBookWhatsAppShareUrl(book);
  const coverSrc = book.imagem_url || '/assets/images/logo.png';
  const hasHtmlContent = Boolean(book.conteudo && /<[a-z][\s\S]*>/i.test(book.conteudo));

  const handleCopyLink = async () => {
    const shareUrl = getBookShareUrl(book.slug);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Link da página do livro copiado!');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      notify(shareUrl);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-[260px,1fr] lg:grid-cols-[290px,1fr] gap-6 sm:gap-8 items-start">
        {/* Coluna da Capa + Ações Visuais */}
        <div className="flex flex-col gap-3 max-w-[260px] mx-auto md:max-w-none w-full">
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="group relative rounded-2xl overflow-hidden border border-brand-border dark:border-[#2C4568] shadow-editorial text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            aria-label={`Ampliar capa do livro ${book.titulo}`}
          >
            <BookCoverImage
              src={coverSrc}
              alt={book.imagem_alt || `Capa do livro ${book.titulo}`}
              sizes="(max-width: 768px) 260px, 300px"
              priority
              imgClassName="motion-safe:group-hover:scale-[1.03] motion-safe:transition-transform motion-safe:duration-500"
            />
            <span className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-navy/90 text-brand-paper text-[11px] font-semibold border border-brand-gold/40 backdrop-blur-sm shadow-md">
              <ZoomIn className="w-3.5 h-3.5 text-brand-goldBright" />
              Toque para ampliar
            </span>
          </button>

          {videoUrl && (
            <div className="space-y-2">
              {youtubeId ? (
                <button
                  type="button"
                  onClick={() => setShowVideoEmbed((v) => !v)}
                  aria-expanded={showVideoEmbed}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-brand-paperDim dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] text-xs font-bold text-brand-navy dark:text-brand-paper hover:border-brand-gold transition-colors"
                >
                  <PlayCircle className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                  <span>{showVideoEmbed ? 'Ocultar vídeo de apresentação' : 'Assistir vídeo de apresentação'}</span>
                </button>
              ) : (
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-brand-paperDim dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] text-xs font-bold text-brand-navy dark:text-brand-paper hover:border-brand-gold transition-colors"
                >
                  <PlayCircle className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                  <span>Vídeo de apresentação</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                </a>
              )}
            </div>
          )}

          {/* Compartilhamento Rápido */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-ink text-xs font-semibold text-brand-navy dark:text-brand-paper hover:border-brand-gold transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-brand-teal dark:text-[#8EC9B1]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-brand-royal dark:text-brand-goldBright" />
                  <span>Copiar link</span>
                </>
              )}
            </button>

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-brand-teal/40 bg-brand-sageSoft dark:bg-brand-ink text-xs font-semibold text-brand-teal dark:text-[#8EC9B1] hover:border-brand-teal transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Coluna Editorial + Lojas */}
        <div className="flex flex-col min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {book.destaque && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-brand-gold text-brand-navy">
                <Sparkles className="w-3 h-3" />
                Destaque
              </span>
            )}
            {book.tags && book.tags.length > 0 ? (
              book.tags.map((tag) => (
                <Link
                  key={tag.slug}
                  to={`/livros/tema/${encodeURIComponent(tag.slug)}`}
                  onClick={onDedicatedPageClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-goldSoft text-brand-goldDeep dark:bg-brand-ink dark:text-brand-goldBright border border-brand-gold/30 hover:border-brand-gold transition-colors"
                >
                  <BookOpen className="w-3 h-3" />
                  {tag.nome}
                </Link>
              ))
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-goldSoft text-brand-goldDeep dark:bg-brand-ink dark:text-brand-goldBright border border-brand-gold/30">
                <BookOpen className="w-3 h-3" />
                Obra Autoral
              </span>
            )}
            {book.formato && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-brand-blueSoft text-brand-royal dark:bg-brand-ink dark:text-brand-blueMuted border border-brand-royal/20">
                <Layers className="w-3 h-3" />
                {book.formato}
              </span>
            )}
          </div>

          <h2
            id="book-detail-title"
            className="font-serif text-xl sm:text-3xl font-bold text-brand-navy dark:text-brand-paper leading-tight break-words"
          >
            {book.titulo}
          </h2>

          {book.subtitulo && (
            <p className="mt-1.5 text-sm sm:text-base font-medium text-[#4C5667] dark:text-[#C5D1E0]">
              {book.subtitulo}
            </p>
          )}

          <p className="text-xs font-semibold uppercase tracking-wider text-brand-royal dark:text-brand-goldBright mt-2">
            Autor: Prof. Me. Richard
          </p>

          {/* Lojas onde comprar — posicionadas logo acima/junto à sinopse para conversão imediata */}
          <div className="mt-5 p-4 sm:p-5 rounded-2xl bg-brand-paper dark:bg-brand-ink border border-brand-gold/40 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-navy dark:text-brand-goldBright flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright" />
                {purchaseLinks.length > 0
                  ? `Onde comprar (${purchaseLinks.length} ${purchaseLinks.length === 1 ? 'loja oficial' : 'lojas oficiais'})`
                  : 'Disponibilidade da obra'}
              </p>
              {showDedicatedPageLink && (
                <Link
                  to={canonicalPath}
                  onClick={onDedicatedPageClick}
                  className="text-xs font-semibold text-brand-royal dark:text-brand-blueMuted hover:underline"
                >
                  Página do livro →
                </Link>
              )}
            </div>

            {purchaseLinks.length > 0 ? (
              <div
                className={`grid gap-2.5 ${
                  purchaseLinks.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {purchaseLinks.map((item, idx) => (
                  <a
                    key={`${item.store}-${idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => portalApi.trackPurchaseClick(book.id, item.store, trackingOrigin)}
                    className={`group min-h-[52px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all ${
                      item.isPrimary
                        ? 'bg-brand-gold hover:bg-brand-goldBright border-brand-gold text-brand-navy shadow-md motion-safe:hover:-translate-y-0.5'
                        : 'bg-brand-ivory hover:bg-brand-paperDim border-brand-border hover:border-brand-royal text-brand-navy dark:bg-brand-slate dark:hover:bg-[#1E3659] dark:border-[#2C4568] dark:hover:border-brand-goldBright dark:text-brand-paper'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StoreBrandIcon kind={item.kind} isPrimary={item.isPrimary} />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold truncate">{item.store}</p>
                        <p
                          className={`text-xs truncate ${
                            item.isPrimary
                              ? 'text-brand-navy/85 font-medium'
                              : 'text-[#5A6577] dark:text-brand-blueMuted'
                          }`}
                        >
                          {item.label}
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 shrink-0 opacity-80 group-hover:opacity-100" />
                  </a>
                ))}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#4C5667] dark:text-brand-blueMuted leading-relaxed">
                  Link direto da editora/loja ainda não cadastrado para esta edição. Você pode consultar a disponibilidade pela busca:
                </p>
                <a
                  href={buildExplicitStoreSearchUrl(book.titulo)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() =>
                    portalApi.trackPurchaseClick(book.id, 'Busca Amazon', trackingOrigin)
                  }
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate hover:border-brand-gold text-xs font-bold text-brand-navy dark:text-brand-paper shrink-0 transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-brand-goldDeep dark:text-brand-goldBright" />
                  Buscar nesta loja (Amazon)
                  <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                </a>
              </div>
            )}
          </div>

          {/* Vídeo incorporado sob demanda (sem peso no carregamento inicial) */}
          {showVideoEmbed && youtubeId && (
            <div className="mt-5 rounded-2xl overflow-hidden border border-brand-border dark:border-[#2C4568] bg-black aspect-video shadow-md">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                title={`Vídeo de apresentação: ${book.titulo}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          )}

          {/* Sinopse e Conteúdo Rico Sanitizado */}
          <div className="mt-5 space-y-3 text-sm sm:text-[15px] text-[#2F3A4A] dark:text-[#D5DEE9] leading-relaxed break-words">
            {book.descricao && <p>{book.descricao}</p>}

            {book.conteudo &&
              (hasHtmlContent ? (
                <div
                  className="prose-portal text-sm sm:text-[15px]"
                  dangerouslySetInnerHTML={{ __html: book.conteudo }}
                />
              ) : (
                <div className="whitespace-pre-line">{book.conteudo}</div>
              ))}

            {!book.descricao && !book.conteudo && (
              <p>
                Obra autoral do Professor Me. Richard desenvolvida com linguagem clara, rigor conceitual e aplicações práticas para estudantes e professores.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Navegação Anterior / Próximo Livro */}
      {(anterior || proximo) && (
        <nav
          aria-label="Navegação entre livros"
          className="pt-5 border-t border-brand-border dark:border-[#2C4568] grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {anterior ? (
            onNavigateNeighbor ? (
              <button
                type="button"
                onClick={() => onNavigateNeighbor(anterior.slug)}
                className="min-h-[48px] w-full min-w-0 flex items-center gap-3 p-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-gold text-left transition-colors overflow-hidden"
              >
                <ArrowLeft className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted">
                    Livro anterior
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-brand-navy dark:text-brand-paper truncate">
                    {anterior.titulo}
                  </span>
                </div>
              </button>
            ) : (
              <Link
                to={getBookCanonicalPath(anterior.slug)}
                className="min-h-[48px] w-full min-w-0 flex items-center gap-3 p-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-gold text-left transition-colors overflow-hidden"
              >
                <ArrowLeft className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted">
                    Livro anterior
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-brand-navy dark:text-brand-paper truncate">
                    {anterior.titulo}
                  </span>
                </div>
              </Link>
            )
          ) : (
            <div className="hidden sm:block" />
          )}

          {proximo &&
            (onNavigateNeighbor ? (
              <button
                type="button"
                onClick={() => onNavigateNeighbor(proximo.slug)}
                className="min-h-[48px] w-full min-w-0 flex items-center justify-end gap-3 p-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-gold text-right transition-colors overflow-hidden"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted">
                    Próximo livro
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-brand-navy dark:text-brand-paper truncate">
                    {proximo.titulo}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
              </button>
            ) : (
              <Link
                to={getBookCanonicalPath(proximo.slug)}
                className="min-h-[48px] w-full min-w-0 flex items-center justify-end gap-3 p-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-gold text-right transition-colors overflow-hidden"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-wider text-[#5B6475] dark:text-brand-blueMuted">
                    Próximo livro
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-brand-navy dark:text-brand-paper truncate">
                    {proximo.titulo}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
              </Link>
            ))}
        </nav>
      )}

      {/* Lightbox de Zoom da Capa */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Capa ampliada de ${book.titulo}`}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Fechar ampliação da capa"
            className="fixed top-4 right-4 z-[75] min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={coverSrc}
            alt={`Capa ampliada de ${book.titulo}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] max-w-[92vw] object-contain rounded-xl shadow-2xl cursor-default"
          />
        </div>
      )}
    </div>
  );
};
