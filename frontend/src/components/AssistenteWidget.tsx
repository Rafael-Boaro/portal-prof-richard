import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError, portalApi } from '../services/api';
import type {
  AttachmentItem,
  BotBookItem,
  BotChip,
  BotConfigPublic,
  BotLinkItem,
  BotMaterialItem,
  BotReply,
} from '../types/portal';
import { BookCoverImage } from './BookCoverImage';
import { StoreBrandIcon } from './StoreBrandIcon';
import { detectStoreKind } from '../utils/bookStore';

interface AssistenteWidgetProps {
  onPreviewPdf: (item: AttachmentItem) => void;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  reply?: BotReply;
  isError?: boolean;
}

const STORAGE_KEY = 'prof_richard_bot_history_v1';
const HINT_KEY = 'prof_richard_bot_hint_seen_v1';
const MAX_MESSAGE_LEN = 300;

function loadStoredMessages(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-30) : [];
  } catch {
    return [];
  }
}

function saveStoredMessages(messages: ChatMessage[]): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  } catch {
    // sessionStorage indisponível
  }
}

export const AssistenteWidget: React.FC<AssistenteWidgetProps> = ({ onPreviewPdf }) => {
  const [config, setConfig] = useState<BotConfigPublic | null>(null);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadStoredMessages());
  const [flowState, setFlowState] = useState<Record<string, unknown> | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showPulseHint, setShowPulseHint] = useState(false);

  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    portalApi
      .assistenteConfig()
      .then((res) => {
        if (!active || !res.ativo) return;
        setConfig(res);

        // Destaque discreto 1x por sessão respeitando prefers-reduced-motion
        try {
          const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          if (!reduced && !sessionStorage.getItem(HINT_KEY)) {
            setShowPulseHint(true);
            sessionStorage.setItem(HINT_KEY, '1');
            window.setTimeout(() => setShowPulseHint(false), 4500);
          }
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Silencioso se o bot estiver desligado (404) ou offline
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveStoredMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open]);

  // Focus trap, Esc fecha e devolve foco ao botão flutuante
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 640) {
      document.body.style.overflow = 'hidden';
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      triggerBtnRef.current?.focus();
    };
  }, [open]);

  const handleOpen = useCallback(() => {
    setShowPulseHint(false);
    setOpen(true);
    setMessages((prev) => {
      if (prev.length > 0 || !config) return prev;
      return [
        {
          id: `welcome-${Date.now()}`,
          sender: 'bot',
          text: config.saudacao,
          reply: {
            tipo: 'texto',
            texto: config.saudacao,
            itens: [],
            chips: config.chips_iniciais,
            confianca: 1,
            intencao: 'saudacao',
          },
        },
      ];
    });
  }, [config]);

  const sendMessage = useCallback(
    async (text: string, overrideState?: Record<string, unknown> | null) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setSending(true);

      try {
        const stateToSend = overrideState !== undefined ? overrideState : flowState;
        const res = await portalApi.assistenteEnviar(trimmed, stateToSend);
        setFlowState(res.resposta.estado ?? null);
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sender: 'bot',
            text: res.resposta.texto,
            reply: res.resposta,
          },
        ]);
      } catch (err) {
        setFlowState(null);
        const fallbackText =
          err instanceof ApiError && err.status === 429
            ? err.message
            : 'Desculpe, não consegui consultar o assistente agora. Você pode falar diretamente com o Prof. Richard pela página de Contato.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'bot',
            text: fallbackText,
            isError: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [flowState, sending]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleChipClick = (chip: BotChip) => {
    void sendMessage(chip.mensagem, chip.estado ?? null);
  };

  const handleClear = () => {
    setFlowState(null);
    if (!config) {
      setMessages([]);
      return;
    }
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: config.saudacao,
        reply: {
          tipo: 'texto',
          texto: config.saudacao,
          itens: [],
          chips: config.chips_iniciais,
          confianca: 1,
          intencao: 'saudacao',
        },
      },
    ]);
  };

  if (!config || !config.ativo) {
    return null;
  }

  const renderBookCard = (book: BotBookItem) => (
    <div
      key={`book-${book.id}`}
      className="rounded-xl bg-brand-ivory dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] p-2.5 flex flex-col gap-2"
    >
      <div className="flex gap-2.5 items-start">
        <div className="w-12 h-16 rounded-lg overflow-hidden bg-brand-paperDim dark:bg-brand-slate shrink-0 border border-brand-border/60 dark:border-[#2C4568]">
          <BookCoverImage
            src={book.imagem_url}
            alt={book.titulo}
            sizes="48px"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-brand-navy dark:text-brand-paper line-clamp-2 leading-snug">
            {book.titulo}
          </p>
          {book.formato && (
            <p className="text-[11px] text-[#5B6475] dark:text-brand-blueMuted mt-0.5 truncate">
              {book.formato}
            </p>
          )}
          <Link
            to={book.url}
            onClick={() => {
              portalApi.trackBookOpen(book.id, 'bot');
              setOpen(false);
            }}
            className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold text-brand-royal dark:text-brand-goldBright hover:underline"
          >
            Ver livro
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {book.links_compra.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-brand-border/60 dark:border-[#2C4568]">
          {book.links_compra.slice(0, 3).map((link, idx) => {
            const storeName = link.store || link.label || 'Loja';
            return (
              <a
                key={`${book.id}-${idx}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => portalApi.trackPurchaseClick(book.id, storeName, 'bot')}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-gold hover:bg-brand-goldBright text-brand-navy text-[11px] font-bold transition-colors"
              >
                <StoreBrandIcon kind={detectStoreKind(storeName, link.url)} className="w-5 h-5 shrink-0" />
                <span>{link.label || storeName}</span>
                <ExternalLink className="w-3 h-3 opacity-75" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderMaterialCard = (mat: BotMaterialItem) => (
    <div
      key={`mat-${mat.id}`}
      className="rounded-xl bg-brand-ivory dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] p-2.5 space-y-2"
    >
      <div className="flex items-start gap-2">
        <FileText className="w-4 h-4 text-brand-royal dark:text-brand-goldBright shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-brand-navy dark:text-brand-paper leading-snug">
            {mat.nome}
          </p>
          <p className="text-[11px] text-[#5B6475] dark:text-brand-blueMuted">
            {mat.categoria_nome}
            {mat.categoria_serie ? ` • ${mat.categoria_serie}º Ano` : ''} •{' '}
            {mat.material_tipo === 'teorico' ? 'Teórico' : 'Lista'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            onPreviewPdf({
              id: mat.id,
              category_id: 0,
              nome: mat.nome,
              slug: mat.slug ?? '',
              descricao: null,
              tipo: mat.material_tipo,
              tamanho: mat.tamanho_bytes || null,
              downloads: 0,
              ordem: 0,
              categoria_nome: mat.categoria_nome,
              categoria_serie: mat.categoria_serie,
              download_url: mat.download_url,
              preview_url: mat.preview_url,
            });
            setOpen(false);
          }}
          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-paperDim dark:bg-brand-slate text-brand-navy dark:text-brand-paper text-[11px] font-semibold hover:bg-brand-goldSoft dark:hover:bg-[#1E3659] transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          Visualizar
        </button>
        <a
          href={mat.download_url}
          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-navy dark:bg-brand-gold text-brand-paper dark:text-brand-navy text-[11px] font-bold hover:opacity-90 transition-opacity"
        >
          <Download className="w-3.5 h-3.5" />
          Baixar PDF
        </a>
      </div>
    </div>
  );

  const renderLinkCard = (item: BotLinkItem, idx: number) => {
    const url = item.url || item.link_url || '/contato';
    const label = item.cta_label || item.link_label || 'Abrir página';
    return (
      <Link
        key={`link-${idx}`}
        to={url}
        onClick={() => setOpen(false)}
        className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl bg-brand-ivory dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] px-3 py-2 text-xs font-bold text-brand-royal dark:text-brand-goldBright hover:border-brand-gold transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Mail className="w-4 h-4 shrink-0" />
          {label}
        </span>
        <ArrowUpRight className="w-4 h-4 shrink-0" />
      </Link>
    );
  };

  return (
    <>
      {/* Botão flutuante sem colidir com VLibras (centro-direita) nem MobileBottomNav (base) */}
      {!open && (
        <button
          ref={triggerBtnRef}
          type="button"
          onClick={handleOpen}
          aria-label={`Abrir ${config.nome}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 lg:bottom-6 lg:right-6 z-40 min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand-navy dark:bg-brand-gold text-[#F8F5EE] dark:text-brand-navy border-2 border-brand-gold dark:border-brand-navy font-bold text-sm shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-transform ${
            showPulseHint ? 'ring-4 ring-brand-gold/50 motion-safe:animate-pulse' : ''
          }`}
        >
          <BookOpen className="w-4 h-4 text-brand-goldBright dark:text-brand-navy shrink-0" />
          <span>Dúvidas?</span>
        </button>
      )}

      {/* Painel do Chat: tela cheia no celular, flutuante no desktop */}
      {open && (
        <div
          className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-[75] flex flex-col sm:w-[400px] sm:max-w-[calc(100vw-2rem)] sm:h-[600px] sm:max-h-[85dvh]"
          role="dialog"
          aria-modal="true"
          aria-label={config.nome}
          ref={dialogRef}
        >
          <div className="flex flex-col h-full w-full bg-brand-paper dark:bg-brand-slate sm:rounded-2xl shadow-2xl border-0 sm:border border-brand-border dark:border-[#2C4568] overflow-hidden">
            {/* Cabeçalho */}
            <div className="bg-brand-navy dark:bg-brand-ink text-[#F8F5EE] px-4 py-3 flex items-center justify-between gap-2 border-b border-brand-gold/35 shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#1E3659] border border-brand-gold/45 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-brand-goldBright" />
                </div>
                <div className="min-w-0">
                  <p className="font-serif font-bold text-sm leading-tight truncate text-[#F8F5EE]">
                    {config.nome}
                  </p>
                  <p className="text-[11px] text-[#C8D6E6] truncate">
                    Assistente automático do portal
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Limpar conversa"
                  aria-label="Limpar conversa"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#C8D6E6] hover:text-white hover:bg-[#1E3659] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Fechar assistente"
                  aria-label="Fechar assistente"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#C8D6E6] hover:text-white hover:bg-[#1E3659] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Aviso de privacidade */}
            <div className="px-4 py-1.5 bg-brand-paperDim dark:bg-brand-ink/80 border-b border-brand-border/70 dark:border-[#2C4568] text-[11px] text-[#4C5667] dark:text-brand-blueMuted flex items-center justify-between gap-2 shrink-0">
              <span>Não envie dados pessoais.</span>
              <Link
                to="/privacidade"
                onClick={() => setOpen(false)}
                className="underline hover:text-brand-navy dark:hover:text-white shrink-0"
              >
                Privacidade
              </Link>
            </div>

            {/* Mensagens */}
            <div
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3"
              aria-live="polite"
              aria-relevant="additions"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                      msg.sender === 'user'
                        ? 'bg-brand-navy dark:bg-brand-gold text-[#F8F5EE] dark:text-brand-navy rounded-br-sm font-medium'
                        : 'bg-brand-ivory dark:bg-brand-ink text-brand-navy dark:text-brand-paper border border-brand-border dark:border-[#2C4568] rounded-bl-sm'
                    }`}
                  >
                    {msg.reply?.tipo === 'faq' && msg.reply.html ? (
                      <div
                        className="prose-portal text-sm [&_p]:mb-1.5 [&_p:last-child]:mb-0"
                        dangerouslySetInnerHTML={{ __html: msg.reply.html }}
                      />
                    ) : (
                      <p className="whitespace-pre-line">{msg.text}</p>
                    )}

                    {msg.isError && (
                      <Link
                        to="/contato"
                        onClick={() => setOpen(false)}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-brand-royal dark:text-brand-goldBright underline"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Ir para a página de Contato
                      </Link>
                    )}

                    {/* Itens reais (livros, materiais PDF ou links) */}
                    {msg.reply && msg.reply.itens.length > 0 && (
                      <div className="mt-2.5 space-y-2">
                        {msg.reply.itens.map((item, idx) => {
                          if (item.tipo === 'livro') return renderBookCard(item);
                          if (item.tipo === 'material') return renderMaterialCard(item);
                          return renderLinkCard(item, idx);
                        })}
                      </div>
                    )}

                    {/* Fonte + Ver todos os resultados */}
                    {msg.reply && (msg.reply.fonte || msg.reply.busca_url) && (
                      <div className="mt-2.5 pt-2 border-t border-brand-border/60 dark:border-[#2C4568] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        {msg.reply.fonte && (
                          <Link
                            to={msg.reply.fonte.url}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 font-semibold text-brand-royal dark:text-brand-goldBright hover:underline"
                          >
                            Fonte: {msg.reply.fonte.label}
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        )}
                        {msg.reply.busca_url && (
                          <Link
                            to={msg.reply.busca_url}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 font-semibold text-[#5B6475] dark:text-brand-blueMuted hover:text-brand-navy dark:hover:text-white"
                          >
                            <Search className="w-3 h-3" />
                            Ver todos os resultados
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Chips de resposta rápida (apenas na última mensagem do bot) */}
                  {msg.sender === 'bot' &&
                    msg.id === messages[messages.length - 1]?.id &&
                    msg.reply?.chips &&
                    msg.reply.chips.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                        {msg.reply.chips.map((chip, idx) => (
                          <button
                            key={`${msg.id}-chip-${idx}`}
                            type="button"
                            disabled={sending}
                            onClick={() => handleChipClick(chip)}
                            className="min-h-[40px] px-3 py-1.5 rounded-full text-xs font-semibold bg-brand-ivory dark:bg-brand-ink border border-brand-gold/60 text-brand-navy dark:text-brand-paper hover:bg-brand-goldSoft dark:hover:bg-[#1E3659] transition-colors disabled:opacity-50"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {sending && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm bg-brand-ivory dark:bg-brand-ink border border-brand-border dark:border-[#2C4568] px-3.5 py-2 text-xs text-[#5B6475] dark:text-brand-blueMuted">
                    Digitando...
                  </div>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Formulário de envio */}
            <form
              onSubmit={handleSubmit}
              className="p-2.5 sm:p-3 bg-brand-ivory dark:bg-brand-ink border-t border-brand-border dark:border-[#2C4568] flex items-center gap-2 shrink-0 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:pb-3"
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={MAX_MESSAGE_LEN}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Digite sua dúvida sobre livros ou PDFs..."
                aria-label="Mensagem para o assistente"
                className="min-w-0 flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-brand-paper dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] text-base sm:text-sm text-brand-navy dark:text-brand-paper placeholder:text-[#7A8494] focus:outline-none focus:border-brand-royal dark:focus:border-brand-goldBright"
              />
              <button
                type="submit"
                disabled={sending || input.trim().length === 0}
                aria-label="Enviar mensagem"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-bold transition-colors disabled:opacity-45 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
