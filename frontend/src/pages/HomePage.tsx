import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { BookDetailModal } from '../components/BookDetailModal';
import { HomeHeroSection } from '../components/sections/HomeHeroSection';
import { portalApi } from '../services/api';
import type { PortalStats, PostItem, SerieSummary } from '../types/portal';
import { getResponsiveImageProps } from '../utils/responsiveImages';

const SERIE_DESCRIPTIONS: Record<number, { subtitle: string; topics: string }> = {
  1: {
    subtitle: 'Base sólida do Ensino Médio',
    topics: 'Funções Exponencial e Logarítmica, PA & PG, Cinemática, Dinâmica e Energia.',
  },
  2: {
    subtitle: 'Aprofundamento e prática',
    topics: 'Trigonometria no triângulo, revisões dirigidas e preparação seriada.',
  },
  3: {
    subtitle: 'Reta final para ENEM & Prova Paulista',
    topics: 'Estatística, Geometria Espacial, Eletrodinâmica e Resistores.',
  },
};

export const HomePage: React.FC = () => {
  const [livros, setLivros] = useState<PostItem[]>([]);
  const [livrosDestaque, setLivrosDestaque] = useState<PostItem[]>([]);
  const [cursos, setCursos] = useState<PostItem[]>([]);
  const [seriesSummary, setSeriesSummary] = useState<SerieSummary[]>([]);
  const [stats, setStats] = useState<PortalStats>({
    livros: 0,
    publicacoes: 0,
    pdfs: 0,
    downloads: 0,
  });
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);
  const [showAllBooksInHome, setShowAllBooksInHome] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    portalApi
      .home()
      .then((res) => {
        if (!active) return;
        setLivros(res.livros);
        setLivrosDestaque(res.livros_destaque || []);
        setCursos(res.cursos);
        setSeriesSummary(res.series_summary);
        setStats(res.stats);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Destaques definidos pelo admin (ordenados por `ordem`), com demais livros na grade complementar
  const highlightedBooks = useMemo(() => {
    if (livrosDestaque.length > 0) return livrosDestaque;
    return livros.slice(0, 4);
  }, [livrosDestaque, livros]);

  const highlightedIds = useMemo(
    () => new Set(highlightedBooks.map((b) => b.id)),
    [highlightedBooks]
  );

  const otherBooks = useMemo(
    () => livros.filter((b) => !highlightedIds.has(b.id)),
    [livros, highlightedIds]
  );

  const visibleOtherBooks = showAllBooksInHome ? otherBooks : otherBooks.slice(0, 4);
  const profPhoto = getResponsiveImageProps('/assets/images/professor.jpeg', '96px', 240, 240);

  return (
    <>
      {/* 1. Hero Compacto (garante vitrine visível já na 1ª dobra do celular) */}
      <HomeHeroSection
        booksCount={stats.livros || livros.length}
        pdfsCount={stats.pdfs}
      />

      {/* 2. Vitrine Principal de Livros (Destaques em Carrossel Mobile + Grade Editorial) */}
      <section
        id="vitrine-livros"
        className="py-6 sm:py-12 bg-brand-paper dark:bg-brand-ink border-b border-brand-border dark:border-[#2C4568] overflow-x-clip"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-widest text-brand-goldDeep dark:text-brand-goldBright">
                <Sparkles className="w-3.5 h-3.5" />
                Mais Procurados &amp; Destaques
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-navy dark:text-brand-paper mt-0.5">
                Livros do Professor Richard
              </h2>
            </div>

            <Link
              to="/livros"
              className="min-h-[44px] self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-navy dark:bg-[#1E3659] hover:opacity-95 text-brand-paper border border-brand-gold/40 text-xs sm:text-sm font-bold shrink-0 transition-opacity"
            >
              <span>
                Ver catálogo completo{livros.length > 0 ? ` (${livros.length})` : ''}
              </span>
              <ArrowRight className="w-4 h-4 text-brand-goldBright" />
            </Link>
          </div>

          {/* Destaques: Carrossel com snap no celular (1ª dobra!) + Grade no desktop */}
          {loading ? (
            <div className="no-scrollbar flex overflow-x-auto gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="w-[78vw] max-w-[270px] sm:w-auto sm:max-w-none shrink-0 rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-4 space-y-3"
                >
                  <div className="aspect-[3/4] rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-5 w-4/5 rounded bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                  <div className="h-11 w-full rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-8">
              <div
                aria-label="Livros em destaque"
                className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0"
              >
                {highlightedBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="w-[78vw] max-w-[270px] sm:w-auto sm:max-w-none snap-start shrink-0"
                  >
                    <BookCard
                      book={book}
                      onSelect={setSelectedBook}
                      trackingOrigin="home-destaques"
                      priorityCover={idx < 2}
                      compact
                    />
                  </div>
                ))}
              </div>

              {/* Demais Obras da Coleção */}
              {otherBooks.length > 0 && (
                <div className="pt-6 border-t border-brand-border dark:border-[#2C4568] space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                    <h3 className="font-serif text-lg sm:text-2xl font-bold text-brand-navy dark:text-brand-paper flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-brand-royal dark:text-brand-goldBright shrink-0" />
                      <span>Mais títulos da coleção autoral</span>
                    </h3>
                    <Link
                      to="/livros"
                      className="text-xs sm:text-sm font-bold text-brand-royal dark:text-brand-goldBright hover:underline self-start sm:self-auto shrink-0"
                    >
                      Filtrar por tema →
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {visibleOtherBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        onSelect={setSelectedBook}
                        trackingOrigin="home-grade"
                        compact
                      />
                    ))}
                  </div>

                  {otherBooks.length > 4 && !showAllBooksInHome && (
                    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAllBooksInHome(true)}
                        className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate hover:border-brand-gold text-xs sm:text-sm font-bold text-brand-navy dark:text-brand-paper transition-colors"
                      >
                        Exibir todas as {livros.length} obras aqui
                      </button>
                      <Link
                        to="/livros"
                        className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy text-xs sm:text-sm font-extrabold transition-colors"
                      >
                        Ir para a Livraria Completa
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. Prova de Valor Real: Autor, Formação Acadêmica e Acervo */}
      <section className="py-12 sm:py-16 bg-brand-navy dark:bg-brand-slate text-brand-paper border-b border-brand-gold/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-[1.2fr,0.8fr] gap-8 lg:gap-12 items-center">
            <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-6">
              <picture className="shrink-0">
                {profPhoto.webpSrcSet && (
                  <source type="image/webp" srcSet={profPhoto.webpSrcSet} sizes="96px" />
                )}
                <img
                  src={profPhoto.src}
                  alt="Professor Mestre Richard"
                  width={96}
                  height={96}
                  loading="lazy"
                  decoding="async"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-brand-gold shadow-lg"
                />
              </picture>

              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
                  <Award className="w-3.5 h-3.5" />
                  Autor &amp; Educador desde 2001
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-paper mt-1">
                  Rigor universitário com didática de sala de aula
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-brand-blueMuted leading-relaxed">
                  Mestre em Educação (UNIARA), especialista pelo IFSP e docente na{' '}
                  <strong className="text-brand-paper">Etec (Centro Paula Souza)</strong> e na{' '}
                  <strong className="text-brand-paper">UNIP</strong>. Cada livro nasce da prática real preparando estudantes para a Prova Paulista, vestibulares e cursos de exatas.
                </p>

                <div className="mt-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <Link
                    to="/livros"
                    className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs sm:text-sm transition-colors"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    Explorar livros do autor
                  </Link>
                  <Link
                    to="/sobre"
                    className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-brand-gold/40 hover:border-brand-goldBright text-xs sm:text-sm font-semibold text-brand-paper transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-brand-goldBright shrink-0" />
                    Trajetória acadêmica
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 min-w-0">
              <div className="min-w-0 rounded-2xl bg-[#182F50] dark:bg-brand-ink border border-brand-gold/30 p-2.5 sm:p-4 text-center flex flex-col justify-center">
                <p className="font-mono text-xl sm:text-3xl font-bold text-brand-goldBright">
                  {stats.livros > 0 ? stats.livros : '—'}
                </p>
                <p className="text-[11px] sm:text-xs text-brand-blueMuted mt-1 leading-tight">Livros</p>
              </div>
              <div className="min-w-0 rounded-2xl bg-[#182F50] dark:bg-brand-ink border border-[#2C4568] p-2.5 sm:p-4 text-center flex flex-col justify-center">
                <p className="font-mono text-xl sm:text-3xl font-bold text-[#95B9DF]">
                  {stats.pdfs > 0 ? stats.pdfs : '—'}
                </p>
                <p className="text-[11px] sm:text-xs text-brand-blueMuted mt-1 leading-tight">PDFs grátis</p>
              </div>
              <div className="min-w-0 rounded-2xl bg-[#182F50] dark:bg-brand-ink border border-[#2C4568] p-2.5 sm:p-4 text-center flex flex-col justify-center">
                <p className="font-mono text-xl sm:text-3xl font-bold text-[#8EC9B1]">2001</p>
                <p className="text-[11px] sm:text-xs text-brand-blueMuted mt-1 leading-tight">Desde</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Materiais Gratuitos em PDF por Série (atração de tráfego estudantil) */}
      <section className="py-12 sm:py-16 bg-brand-paper dark:bg-brand-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-royal dark:text-brand-goldBright">
                <FileText className="w-3.5 h-3.5" />
                Apoio Gratuito por Série
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-navy dark:text-brand-paper mt-1">
                Listas de Exercícios &amp; Resumos em PDF
              </h2>
              <p className="text-sm text-[#4C5667] dark:text-[#C5D1E0] mt-1.5 max-w-2xl">
                Acesso 100% livre para estudar por conta própria ou acompanhar as aulas presenciais.
              </p>
            </div>
            <Link
              to="/ensino-medio"
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-brand-royal dark:text-brand-goldBright hover:underline"
            >
              Abrir todo o repositório
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((serie) => {
              const summary = seriesSummary.find((s) => s.serie === serie);
              const meta = SERIE_DESCRIPTIONS[serie];
              return (
                <Link
                  key={serie}
                  to={`/ensino-medio?serie=${serie}`}
                  className={`group rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-6 shadow-sm hover:shadow-editorial hover:border-brand-royal dark:hover:border-brand-goldBright transition-all flex flex-col ${
                    serie === 3 ? 'sm:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-brand-navy text-brand-goldBright font-serif text-lg font-bold group-hover:scale-105 transition-transform">
                      {serie}º
                    </span>
                    {summary && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper font-mono border border-brand-border dark:border-[#2C4568]">
                        {summary.total} PDFs
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper">
                    {serie}º Ano do Ensino Médio
                  </h3>
                  <p className="text-xs font-semibold text-brand-royal dark:text-brand-goldBright mt-1">
                    {meta.subtitle}
                  </p>
                  <p className="text-sm text-[#4C5667] dark:text-[#C5D1E0] mt-2.5 leading-relaxed flex-1">
                    {meta.topics}
                  </p>

                  <div className="mt-5 pt-3.5 border-t border-brand-border dark:border-[#2C4568] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6475] dark:text-brand-blueMuted">
                    <span>
                      {summary
                        ? `${summary.listas} listas • ${summary.teoricos} teóricos`
                        : 'Listas & Material Teórico'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-brand-navy dark:text-brand-goldBright group-hover:translate-x-1 transition-transform">
                      Estudar <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Cursos Gratuitos & Matemágicas */}
      {cursos.length > 0 && (
        <section className="py-14 bg-brand-paperDim/60 dark:bg-brand-slate/50 border-t border-brand-border dark:border-[#2C4568]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-royal dark:text-brand-goldBright">
                  <Layers className="w-3.5 h-3.5" />
                  Trilhas Complementares
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-navy dark:text-brand-paper mt-1">
                  Cursos Recomendados &amp; Matemágicas
                </h2>
              </div>
              <Link
                to="/curiosidades"
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-royal dark:text-brand-goldBright hover:underline"
              >
                <Sparkles className="w-4 h-4" />
                Testar truques de Matemágica →
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cursos.map((curso) => (
                <article
                  key={curso.id}
                  className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 flex flex-col shadow-sm hover:shadow-editorial transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand-sageSoft text-brand-teal dark:bg-brand-ink dark:text-[#8EC9B1]">
                      Gratuito
                    </span>
                    <span className="text-xs font-mono text-[#6A7385] dark:text-brand-blueMuted">
                      Link externo
                    </span>
                  </div>

                  <h3 className="font-serif text-base sm:text-lg font-bold text-brand-navy dark:text-brand-paper leading-snug">
                    {curso.titulo}
                  </h3>
                  {curso.descricao && (
                    <p className="text-xs sm:text-sm text-[#4C5667] dark:text-[#C5D1E0] mt-2 leading-relaxed flex-1">
                      {curso.descricao}
                    </p>
                  )}

                  {curso.link_externo && (
                    <a
                      href={curso.link_externo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 min-h-[40px] inline-flex items-center gap-2 self-start px-4 py-2 rounded-xl bg-brand-navy dark:bg-brand-gold hover:opacity-90 text-brand-paper dark:text-brand-navy text-xs font-bold transition-opacity"
                    >
                      Acessar curso
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <BookDetailModal
        book={selectedBook}
        booksList={livros}
        onSelectBook={setSelectedBook}
        onClose={() => setSelectedBook(null)}
        trackingOrigin="modal-home"
      />
    </>
  );
};
