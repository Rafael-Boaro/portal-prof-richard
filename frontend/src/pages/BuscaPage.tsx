import React, { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { BookOpen, Download, ExternalLink, Eye, FileText, Search, ShoppingBag } from 'lucide-react';
import { BookDetailModal } from '../components/BookDetailModal';
import type { PublicOutletContext } from '../components/PublicLayout';
import { formatBytes } from '../components/PdfPreviewModal';
import { RecommendedBooksBanner } from '../components/RecommendedBooksBanner';
import { portalApi } from '../services/api';
import type { AttachmentItem, PostItem } from '../types/portal';
import { getPrimaryPurchaseLink } from '../utils/bookStore';

export const BuscaPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [inputValue, setInputValue] = useState(initialQ);
  const [anexos, setAnexos] = useState<AttachmentItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [recommendedBooks, setRecommendedBooks] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);

  const { openPdfPreview } = useOutletContext<PublicOutletContext>();
  const activeQuery = searchParams.get('q') || '';

  useEffect(() => {
    setInputValue(activeQuery);
    if (!activeQuery.trim()) {
      setAnexos([]);
      setPosts([]);
      setRecommendedBooks([]);
      return;
    }

    let active = true;
    setLoading(true);
    portalApi
      .busca(activeQuery)
      .then((res) => {
        if (!active) return;
        setAnexos(res.anexos);
        setPosts(res.posts);
        setRecommendedBooks(res.livros_recomendados || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const total = anexos.length + posts.length;

  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            Pesquisa Integrada
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-2 text-brand-paper">
            O que você quer estudar hoje?
          </h1>
          <p className="text-brand-blueMuted mt-2 text-sm sm:text-base">
            Encontre listas de exercícios, resumos teóricos, livros autorais e matemágicas.
          </p>

          <form onSubmit={handleSubmit} role="search" className="mt-7 flex flex-col sm:flex-row gap-2.5 sm:gap-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#6A7385] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ex: Cinemática, Logaritmo, Eletrodinâmica, Prova Paulista..."
                className="w-full appearance-none pl-11 pr-4 py-3.5 rounded-full bg-brand-ivory text-brand-navy placeholder:text-[#7A8494] text-base focus:outline-none shadow-lg"
                required
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-full bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-bold text-sm transition-colors shrink-0"
            >
              Buscar
            </button>
          </form>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {!activeQuery.trim() ? (
            <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-10 text-center">
              <p className="text-[#4C5667] dark:text-brand-blueMuted text-sm mb-4">
                Digite um tema acima ou explore uma sugestão rápida:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {['Cinemática', 'Estatística', 'Geometria Espacial', 'MAXIMA', 'Prova Paulista'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchParams({ q: term })}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper hover:bg-brand-goldSoft dark:hover:bg-[#1E3659] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-10">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border dark:border-[#2C4568] pb-3">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-brand-navy dark:text-brand-paper break-words min-w-0">
                  Resultados para &ldquo;{activeQuery}&rdquo;
                </h2>
                <span className="text-xs font-mono text-[#5B6475] dark:text-brand-blueMuted shrink-0">
                  {total} {total === 1 ? 'item encontrado' : 'itens encontrados'}
                </span>
              </div>

              {recommendedBooks.length > 0 && (
                <RecommendedBooksBanner
                  books={recommendedBooks}
                  heading={`Livro recomendado para "${activeQuery}"`}
                  subtitle="Aprofunde este tema com teoria completa e exercícios comentados pelo Prof. Richard."
                  onSelectBook={setSelectedBook}
                  trackingOrigin="busca-recomendado"
                />
              )}

              {total === 0 ? (
                <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-12 text-center">
                  <p className="text-[#4C5667] dark:text-brand-blueMuted mb-5">
                    Nenhum material encontrado com esse termo. Tente termos mais amplos ou explore por série.
                  </p>
                  <Link
                    to="/ensino-medio"
                    className="inline-flex items-center px-5 py-2.5 rounded-xl bg-brand-navy text-brand-paper text-sm font-semibold"
                  >
                    Explorar Ensino Médio
                  </Link>
                </div>
              ) : (
                <>
                  {anexos.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-serif text-lg font-bold text-brand-navy dark:text-brand-paper flex items-center gap-2">
                        <FileText className="w-5 h-5 text-brand-royal dark:text-brand-goldBright" />
                        Materiais em PDF ({anexos.length})
                      </h3>
                      {anexos.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-sm sm:text-base text-brand-navy dark:text-brand-paper break-words">
                              {a.nome}
                            </p>
                            <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted mt-0.5 break-words">
                              {a.categoria_nome || 'Geral'}
                              {a.categoria_serie ? ` • ${a.categoria_serie}º Ano` : ''}
                              {` • ${
                                a.tipo === 'lista'
                                  ? 'Lista de Exercícios'
                                  : a.tipo === 'teorico'
                                    ? 'Material Teórico'
                                    : 'Material Complementar'
                              }`}
                              {` • ${formatBytes(a.tamanho)}`}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => openPdfPreview(a)}
                              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-brand-border dark:border-[#2C4568] text-brand-navy dark:text-brand-paper hover:border-brand-royal"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              Visualizar
                            </button>
                            <a
                              href={a.download_url}
                              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-gold hover:bg-brand-goldBright text-brand-navy"
                            >
                              <Download className="w-3.5 h-3.5 shrink-0" />
                              Baixar
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {posts.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-serif text-lg font-bold text-brand-navy dark:text-brand-paper flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-brand-goldDeep dark:text-brand-goldBright" />
                        Livros, Cursos &amp; Curiosidades ({posts.length})
                      </h3>
                      {posts.map((post) => {
                        const isBook = post.categoria_slug === 'livros';
                        return (
                          <article
                            key={post.id}
                            className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5"
                          >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-royal dark:text-brand-goldBright">
                              {post.categoria_nome || 'Publicação'}
                            </span>
                            <h4 className="font-serif text-lg font-bold text-brand-navy dark:text-brand-paper mt-1">
                              {post.titulo}
                            </h4>
                            {post.descricao && (
                              <p className="text-sm text-[#4C5667] dark:text-[#D5DEE9] mt-1.5 leading-relaxed">
                                {post.descricao}
                              </p>
                            )}
                            {isBook ? (
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                {(() => {
                                  const primary = getPrimaryPurchaseLink(post);
                                  if (!primary) return null;
                                  return (
                                    <a
                                      href={primary.url}
                                      target="_blank"
                                      rel="noopener noreferrer sponsored"
                                      onClick={() =>
                                        portalApi.trackPurchaseClick(
                                          post.id,
                                          primary.store,
                                          'busca-resultado'
                                        )
                                      }
                                      className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy text-xs font-extrabold transition-colors"
                                    >
                                      <ShoppingBag className="w-3.5 h-3.5" />
                                      {primary.kind === 'amazon' ? 'Comprar na Amazon' : 'Comprar'}
                                      <ExternalLink className="w-3 h-3 opacity-75" />
                                    </a>
                                  );
                                })()}
                                <button
                                  type="button"
                                  onClick={() => setSelectedBook(post)}
                                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-border dark:border-[#2C4568] hover:border-brand-gold text-brand-navy dark:text-brand-paper text-xs font-bold transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5 text-brand-royal dark:text-brand-goldBright" />
                                  Ver detalhes da obra
                                </button>
                              </div>
                            ) : (
                              post.link_externo && (
                                <a
                                  href={post.link_externo}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-goldDeep dark:text-brand-goldBright hover:underline"
                                >
                                  Acessar material externo
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <BookDetailModal book={selectedBook} onClose={() => setSelectedBook(null)} />
    </>
  );
};
