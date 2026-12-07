import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ExternalLink, Search, Sparkles } from 'lucide-react';
import { MagicFlipCard } from '../components/MagicFlipCard';
import { MagicSimulator } from '../components/MagicSimulator';
import { portalApi } from '../services/api';
import type { PostItem } from '../types/portal';

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

export const CuriosidadesPage: React.FC = () => {
  const [itens, setItens] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    let active = true;
    portalApi
      .curiosidades()
      .then((res) => {
        if (!active) return;
        setItens(res.curiosidades);
        if (res.curiosidades.length > 0) {
          setOpenIds(new Set([res.curiosidades[0].id]));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleItem = (id: number) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return itens;
    return itens.filter(
      (i) =>
        i.titulo.toLowerCase().includes(q) ||
        stripHtmlTags(i.conteudo || '').toLowerCase().includes(q) ||
        (i.descricao || '').toLowerCase().includes(q)
    );
  }, [itens, filterText]);

  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            <Sparkles className="w-3.5 h-3.5" />
            Lúdico &amp; Pedagógico
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold mt-2 text-brand-paper">
            Curiosidades &amp; Matemágicas
          </h1>
          <p className="text-brand-blueMuted mt-3 max-w-2xl text-sm sm:text-base">
            Truques algébricos, paradoxos numéricos e curiosidades fascinantes explicados passo a
            passo — teste ao vivo no simulador abaixo!
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid lg:grid-cols-[340px,1fr] gap-8 items-center">
            <div className="min-w-0 w-full">
              <MagicFlipCard />
            </div>
            <div className="min-w-0 w-full">
              <MagicSimulator />
            </div>
          </div>

          {/* Convite editorial para o livro Matemágicas */}
          <div className="rounded-2xl bg-brand-navy dark:bg-brand-slate text-brand-paper border border-brand-gold/35 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-brand-goldBright">
                Livro Relacionado
              </span>
              <h2 className="font-serif text-lg sm:text-xl font-bold">
                Gostou dos truques? Conheça o livro &ldquo;Matemágicas&rdquo; do Prof. Richard
              </h2>
              <p className="text-xs sm:text-sm text-brand-blueMuted">
                Dezenas de desafios numéricos e demonstrações encantadoras para impressionar amigos e turmas.
              </p>
            </div>
            <Link
              to="/livros/livro-36"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs sm:text-sm shrink-0 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Ver livro Matemágicas
            </Link>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-bold text-brand-navy dark:text-brand-paper">
                Acervo de Matemágicas ({filtered.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#6A7385] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filtrar curiosidades..."
                  aria-label="Filtrar curiosidades"
                  className="w-full pl-10 pr-4 py-2 rounded-full border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-16 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-10 text-center text-[#5B6475] dark:text-brand-blueMuted">
                Nenhuma curiosidade encontrada.
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((item, idx) => {
                  const isOpen = openIds.has(item.id);
                  const hasHtml = Boolean(item.conteudo && /<[a-z][\s\S]*>/i.test(item.conteudo));
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] overflow-hidden shadow-sm transition-colors hover:border-brand-gold"
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        aria-expanded={isOpen}
                        className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 sm:gap-4 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-goldBright font-mono text-xs font-bold flex items-center justify-center shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-serif text-base sm:text-lg font-semibold text-brand-navy dark:text-brand-paper break-words">
                            {item.titulo}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-brand-goldDeep dark:text-brand-goldBright shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-4 sm:px-6 pb-5 pt-3 border-t border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink break-words">
                          {item.descricao && (
                            <p className="text-sm font-medium text-brand-royal dark:text-brand-goldBright mb-3">
                              {item.descricao}
                            </p>
                          )}

                          {item.conteudo &&
                            (hasHtml ? (
                              <div
                                className="prose-portal text-sm text-[#364152] dark:text-[#D5DEE9]"
                                dangerouslySetInnerHTML={{ __html: item.conteudo }}
                              />
                            ) : (
                              <div className="text-sm text-[#364152] dark:text-[#D5DEE9] leading-relaxed whitespace-pre-line font-sans">
                                {item.conteudo}
                              </div>
                            ))}

                          {item.link_externo && (
                            <div className="mt-4">
                              <a
                                href={item.link_externo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-royal dark:text-brand-goldBright hover:underline"
                              >
                                Ver demonstração externa
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
