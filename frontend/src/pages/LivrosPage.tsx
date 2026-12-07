import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Search, Sparkles, X } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { BookDetailModal } from '../components/BookDetailModal';
import { portalApi } from '../services/api';
import type { PostItem, TagItem } from '../types/portal';

export const LivrosPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [livros, setLivros] = useState<PostItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('todas');
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);

  useEffect(() => {
    let active = true;
    portalApi
      .livros()
      .then((res) => {
        if (!active) return;
        setLivros(res.livros);
        setTags(res.tags || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Mantém suporte retrocompatível a /livros?livro=slug
  useEffect(() => {
    const slugParam = searchParams.get('livro');
    if (!slugParam || livros.length === 0) return;
    const found = livros.find((b) => b.slug === slugParam);
    if (found) setSelectedBook(found);
  }, [livros, searchParams]);

  const handleOpenBook = (book: PostItem) => {
    setSelectedBook(book);
    const next = new URLSearchParams(searchParams);
    next.set('livro', book.slug);
    setSearchParams(next, { replace: true });
  };

  const handleCloseBook = () => {
    setSelectedBook(null);
    if (searchParams.has('livro')) {
      const next = new URLSearchParams(searchParams);
      next.delete('livro');
      setSearchParams(next, { replace: true });
    }
  };

  const featuredBooks = useMemo(
    () => livros.filter((b) => b.destaque),
    [livros]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return livros.filter((b) => {
      const matchTag =
        tagFilter === 'todas' ||
        (b.tags || []).some((t) => t.slug === tagFilter);
      const matchQ =
        !q ||
        b.titulo.toLowerCase().includes(q) ||
        (b.subtitulo || '').toLowerCase().includes(q) ||
        (b.descricao || '').toLowerCase().includes(q) ||
        (b.tags || []).some((t) => t.nome.toLowerCase().includes(q));
      return matchTag && matchQ;
    });
  }, [livros, search, tagFilter]);

  const isFiltering = tagFilter !== 'todas' || search.trim() !== '';

  return (
    <>
      {/* Cabeçalho Editorial Compacto */}
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-8 sm:py-11">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
              <BookOpen className="w-3.5 h-3.5" />
              Livraria Autoral &bull; Matemática, Física e Educação
            </span>
            <h1 className="font-serif text-2xl sm:text-4xl font-bold mt-1.5 text-brand-paper">
              Livros do Prof. Me. Richard
            </h1>
            <p className="text-brand-blueMuted mt-2 max-w-2xl text-sm sm:text-base">
              Obras didáticas para a Prova Paulista, Cálculo, Geometria Analítica, computação algébrica no MAXIMA e divulgação matemática.
            </p>
          </div>

          {!loading && livros.length > 0 && (
            <div className="inline-flex items-center gap-2.5 self-start md:self-auto px-4 py-2 rounded-2xl bg-[#1E3659] border border-brand-gold/35 text-xs font-semibold text-brand-paper shrink-0">
              <span className="font-mono text-base font-bold text-brand-goldBright">
                {livros.length}
              </span>
              <span>obras publicadas</span>
            </div>
          )}
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Seção Mais Vendidos / Destaques (controlada por destaque e ordem no Admin) */}
          {!loading && !isFiltering && featuredBooks.length > 0 && (
            <div className="rounded-3xl bg-brand-paperDim/65 dark:bg-brand-slate/60 border border-brand-gold/35 p-4 sm:p-7 overflow-x-clip">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldDeep dark:text-brand-goldBright">
                    <Sparkles className="w-3.5 h-3.5" />
                    Seleção Principal
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-navy dark:text-brand-paper mt-0.5">
                    Mais Procurados &amp; Destaques
                  </h2>
                </div>
              </div>

              <div className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
                {featuredBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="w-[78vw] max-w-[270px] sm:w-auto sm:max-w-none snap-start shrink-0"
                  >
                    <BookCard
                      book={book}
                      onSelect={handleOpenBook}
                      trackingOrigin="livros-destaques"
                      priorityCover={idx < 2}
                      compact
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Barra de Filtros por Tags Reais do Banco + Busca */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div
              className="no-scrollbar min-w-0 flex-1 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
              role="group"
              aria-label="Filtrar livros por tema"
            >
              <button
                type="button"
                onClick={() => setTagFilter('todas')}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  tagFilter === 'todas'
                    ? 'bg-brand-navy text-brand-paper dark:bg-brand-gold dark:text-brand-navy shadow-sm'
                    : 'bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] text-brand-navy dark:text-brand-paper hover:border-brand-gold'
                }`}
              >
                Todos ({livros.length})
              </button>
              {tags.map((tag) => (
                <button
                  key={tag.slug}
                  type="button"
                  onClick={() => setTagFilter(tag.slug)}
                  className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    tagFilter === tag.slug
                      ? 'bg-brand-navy text-brand-paper dark:bg-brand-gold dark:text-brand-navy shadow-sm'
                      : 'bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] text-brand-navy dark:text-brand-paper hover:border-brand-gold'
                  }`}
                >
                  {tag.nome}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#6A7385] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar livro por título ou assunto..."
                aria-label="Buscar livro por título ou assunto"
                className="w-full appearance-none min-h-[44px] pl-10 pr-10 py-2.5 rounded-full border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal dark:focus:border-brand-goldBright"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpar busca"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6A7385] hover:text-brand-navy dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Catálogo Completo */}
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div
                  key={n}
                  className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-4 space-y-3"
                >
                  <div className="aspect-[3/4] rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-5 w-4/5 rounded bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-4 w-3/5 rounded bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-11 w-full rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-12 text-center space-y-3">
              <p className="font-serif text-lg font-bold text-brand-navy dark:text-brand-paper">
                Nenhum livro encontrado para este filtro
              </p>
              <p className="text-sm text-[#5B6475] dark:text-brand-blueMuted">
                Experimente limpar a busca ou selecionar outra coleção temática acima.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTagFilter('todas');
                  setSearch('');
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-brand-gold text-brand-navy font-bold text-xs"
              >
                Mostrar todos os livros
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-navy dark:text-brand-paper">
                  {isFiltering ? `Resultados (${filtered.length})` : 'Catálogo Completo'}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filtered.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onSelect={handleOpenBook}
                    trackingOrigin="catalogo-livros"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <BookDetailModal
        book={selectedBook}
        booksList={filtered.length > 0 ? filtered : livros}
        onSelectBook={handleOpenBook}
        onClose={handleCloseBook}
        trackingOrigin="modal-catalogo"
      />
    </>
  );
};
