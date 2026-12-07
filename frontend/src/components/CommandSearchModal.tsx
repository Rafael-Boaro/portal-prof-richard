import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Download, FileText, Search, Sparkles, X } from 'lucide-react';
import { portalApi } from '../services/api';
import type { AttachmentItem, PostItem } from '../types/portal';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onPreviewPdf: (item: AttachmentItem) => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  onPreviewPdf,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [anexos, setAnexos] = useState<AttachmentItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setAnexos([]);
      setPosts([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await portalApi.busca(trimmed);
        setAnexos(res.anexos.slice(0, 5));
        setPosts(res.posts.slice(0, 4));
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onClose();
      navigate(`/busca?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#0E1E36]/80 flex items-start justify-center pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-[10vh] pb-3 px-2.5 sm:px-4 overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pesquisa rápida"
    >
      <div className="bg-brand-ivory dark:bg-brand-slate w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[82dvh] flex flex-col rounded-2xl shadow-2xl border border-brand-border dark:border-[#2C4568] overflow-hidden">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-brand-border dark:border-[#2C4568] shrink-0"
        >
          <Search className="w-5 h-5 text-brand-royal dark:text-brand-goldBright shrink-0" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar listas, teoria, livros..."
            className="min-w-0 flex-1 appearance-none bg-transparent text-brand-navy dark:text-brand-paper placeholder:text-[#7A8494] text-base py-1.5 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus({ preventScroll: true });
              }}
              className="px-2 py-1 rounded-md text-xs font-semibold text-[#5B6475] hover:text-brand-navy dark:text-brand-blueMuted dark:hover:text-white shrink-0"
            >
              Limpar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5B6475] hover:text-brand-navy dark:text-brand-blueMuted dark:hover:text-white shrink-0"
            aria-label="Fechar busca"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-4">
          {query.trim().length < 2 && (
            <div className="text-center py-6">
              <p className="text-sm text-[#5B6475] dark:text-brand-blueMuted mb-3">
                Sugestões rápidas para estudar agora:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {['Cinemática', 'Função Exponencial', 'Trigonometria', 'Eletrodinâmica', 'MAXIMA', 'Prova Paulista'].map(
                  (tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(tag)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper hover:bg-brand-goldSoft dark:hover:bg-[#1E3659] transition-colors"
                    >
                      {tag}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {loading && (
            <p className="text-sm text-center text-[#5B6475] dark:text-brand-blueMuted py-6">
              Pesquisando no acervo...
            </p>
          )}

          {!loading && query.trim().length >= 2 && anexos.length === 0 && posts.length === 0 && (
            <p className="text-sm text-center text-[#5B6475] dark:text-brand-blueMuted py-6">
              Nenhum resultado encontrado para &ldquo;{query}&rdquo;.
            </p>
          )}

          {!loading && anexos.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6A7385] dark:text-brand-blueMuted mb-2 px-1">
                Materiais em PDF
              </p>
              <div className="space-y-1.5">
                {anexos.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-brand-paper dark:hover:bg-brand-ink transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPreviewPdf(a);
                      }}
                      className="flex items-center gap-3 min-w-0 text-left flex-1"
                    >
                      <FileText className="w-4 h-4 text-brand-royal dark:text-brand-goldBright shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-brand-navy dark:text-brand-paper truncate">
                          {a.nome}
                        </p>
                        <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted">
                          {a.categoria_nome} {a.categoria_serie ? `• ${a.categoria_serie}º Ano` : ''} &bull;{' '}
                          {a.tipo === 'lista'
                            ? 'Lista de Exercícios'
                            : a.tipo === 'teorico'
                              ? 'Material Teórico'
                              : 'Material Complementar'}
                        </p>
                      </div>
                    </button>
                    <a
                      href={a.download_url}
                      className="p-2 rounded-lg text-brand-goldDeep dark:text-brand-goldBright hover:bg-brand-goldSoft dark:hover:bg-brand-navy"
                      title="Baixar PDF"
                      aria-label={`Baixar ${a.nome}`}
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && posts.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6A7385] dark:text-brand-blueMuted mb-2 px-1">
                Livros, Cursos &amp; Matemágicas
              </p>
              <div className="space-y-1.5">
                {posts.map((p) => {
                  const dest =
                    p.categoria_slug === 'livros'
                      ? `/livros/${encodeURIComponent(p.slug)}`
                      : p.categoria_slug === 'curiosidades'
                        ? '/curiosidades'
                        : '/';
                  const Icon = p.categoria_slug === 'curiosidades' ? Sparkles : BookOpen;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(dest);
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-brand-paper dark:hover:bg-brand-ink text-left transition-colors"
                    >
                      <Icon className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-brand-navy dark:text-brand-paper truncate">
                          {p.titulo}
                        </p>
                        <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted truncate">
                          {p.categoria_nome || 'Publicação'}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#6A7385] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {query.trim().length >= 2 && (
          <div className="px-4 py-2.5 bg-brand-paperDim dark:bg-brand-navy border-t border-brand-border dark:border-[#2C4568] flex justify-end">
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-royal dark:text-brand-goldBright hover:underline"
            >
              Ver todos os resultados para &ldquo;{query.trim()}&rdquo;
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
