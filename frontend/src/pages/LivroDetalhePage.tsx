import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronRight } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { BookShowcasePanel } from '../components/BookShowcasePanel';
import { portalApi } from '../services/api';
import type { BookNeighbor, PostItem } from '../types/portal';
import { getBookCanonicalPath } from '../utils/bookStore';
import { applyClientSeo, buildBookClientSeo } from '../utils/seoClient';

export const LivroDetalhePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [book, setBook] = useState<PostItem | null>(null);
  const [anterior, setAnterior] = useState<BookNeighbor | null>(null);
  const [proximo, setProximo] = useState<BookNeighbor | null>(null);
  const [relacionados, setRelacionados] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setNotFound(false);

    portalApi
      .livroBySlug(slug)
      .then((res) => {
        if (!active) return;
        setBook(res.livro);
        setAnterior(res.anterior);
        setProximo(res.proximo);
        setRelacionados(res.relacionados || []);
        applyClientSeo(buildBookClientSeo(res.livro));
        portalApi.trackBookOpen(res.livro.id, 'pagina-livro');
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
        applyClientSeo({
          title: 'Livro não encontrado — Portal Prof. Richard',
          description: 'Catálogo de livros autorais do Prof. Me. Richard.',
          robots: 'noindex, follow',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="h-5 w-48 rounded-lg bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
          <div className="rounded-3xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-6 sm:p-10 grid md:grid-cols-[280px,1fr] gap-8">
            <div className="aspect-[3/4] rounded-2xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
            <div className="space-y-4">
              <div className="h-6 w-32 rounded-full bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
              <div className="h-10 w-4/5 rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
              <div className="h-24 w-full rounded-2xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
              <div className="h-32 w-full rounded-xl bg-brand-paperDim dark:bg-brand-ink animate-pulse" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (notFound || !book) {
    return (
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-xl px-4 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-brand-goldSoft dark:bg-brand-slate text-brand-goldDeep dark:text-brand-goldBright flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-brand-navy dark:text-brand-paper">
            Livro não encontrado
          </h1>
          <p className="text-sm sm:text-base text-[#4C5667] dark:text-brand-blueMuted">
            Esta obra pode ter sido movida ou o endereço digitado não corresponde a nenhum título publicado no catálogo.
          </p>
          <Link
            to="/livros"
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-bold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ver todos os livros do Prof. Richard
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Breadcrumb Editorial */}
      <div className="bg-brand-paperDim/70 dark:bg-brand-slate/60 border-b border-brand-border dark:border-[#2C4568]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <nav aria-label="Trilha de navegação" className="flex items-center gap-1.5 text-xs text-[#4C5667] dark:text-brand-blueMuted min-w-0">
            <Link to="/" className="hover:text-brand-navy dark:hover:text-brand-paper shrink-0">
              Início
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <Link to="/livros" className="hover:text-brand-navy dark:hover:text-brand-paper shrink-0">
              Livros
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <span className="font-semibold text-brand-navy dark:text-brand-goldBright truncate">
              {book.titulo}
            </span>
          </nav>

          <Link
            to="/livros"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-royal dark:text-brand-goldBright hover:underline shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Catálogo
          </Link>
        </div>
      </div>

      {/* Painel Principal da Obra */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="rounded-3xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-8 lg:p-10 shadow-editorial">
            <BookShowcasePanel
              book={book}
              anterior={anterior}
              proximo={proximo}
              trackingOrigin="pagina-livro"
            />
          </div>

          {/* Outras obras relacionadas */}
          {relacionados.length > 0 && (
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-brand-royal dark:text-brand-goldBright">
                    Continue explorando
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brand-navy dark:text-brand-paper mt-1">
                    Outras obras relacionadas
                  </h2>
                </div>
                <Link
                  to="/livros"
                  className="text-xs sm:text-sm font-semibold text-brand-royal dark:text-brand-goldBright hover:underline shrink-0"
                >
                  Ver todas →
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relacionados.map((rel) => (
                  <BookCard
                    key={rel.id}
                    book={rel}
                    onSelect={(b) => navigate(getBookCanonicalPath(b.slug))}
                    trackingOrigin="relacionados-livro"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};
