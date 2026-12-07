import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronRight, Tag } from 'lucide-react';
import { BookCard } from '../components/BookCard';
import { BookDetailModal } from '../components/BookDetailModal';
import { portalApi } from '../services/api';
import type { PostItem, TagMetaItem } from '../types/portal';
import { applyClientSeo } from '../utils/seoClient';

export const LivrosTemaPage: React.FC = () => {
  const { tag } = useParams<{ tag: string }>();

  const [tagInfo, setTagInfo] = useState<TagMetaItem | null>(null);
  const [livros, setLivros] = useState<PostItem[]>([]);
  const [outrosTemas, setOutrosTemas] = useState<TagMetaItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!tag) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setNotFound(false);

    portalApi
      .livrosPorTema(tag)
      .then((res) => {
        if (!active) return;
        setTagInfo(res.tag);
        setLivros(res.livros);
        setOutrosTemas(res.outros_temas || []);

        const origin = window.location.origin;
        const path = `/livros/tema/${encodeURIComponent(res.tag.slug)}`;
        const title = res.tag.seo_title || `Livros de ${res.tag.nome} — Prof. Me. Richard`;
        const desc =
          res.tag.seo_description ||
          res.tag.descricao ||
          `Coleção de livros autorais sobre ${res.tag.nome} do Prof. Me. Richard.`;

        applyClientSeo({
          title,
          description: desc.slice(0, 160),
          canonicalPath: path,
          ogImage: res.livros[0]?.imagem_url || '/assets/images/og-default.jpg',
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Organization',
                name: 'Portal Prof. Richard',
                url: `${origin}/`,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Início', item: `${origin}/` },
                  { '@type': 'ListItem', position: 2, name: 'Livros', item: `${origin}/livros` },
                  { '@type': 'ListItem', position: 3, name: res.tag.nome, item: `${origin}${path}` },
                ],
              },
              {
                '@type': 'CollectionPage',
                name: title,
                description: desc,
                url: `${origin}${path}`,
                mainEntity: {
                  '@type': 'ItemList',
                  itemListElement: res.livros.map((b, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: `${origin}/livros/${encodeURIComponent(b.slug)}`,
                    name: b.titulo,
                  })),
                },
              },
            ],
          },
        });
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
        applyClientSeo({
          title: 'Tema não encontrado — Portal Prof. Richard',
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
  }, [tag]);

  if (loading) {
    return (
      <section className="py-10 max-w-7xl mx-auto px-4 space-y-6">
        <div className="h-32 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-96 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (notFound || !tagInfo) {
    return (
      <section className="py-16 text-center max-w-xl mx-auto px-4 space-y-4">
        <BookOpen className="w-12 h-12 text-brand-gold mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-brand-navy dark:text-brand-paper">
          Tema não encontrado
        </h1>
        <Link
          to="/livros"
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold text-brand-navy font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Ver todos os livros
        </Link>
      </section>
    );
  }

  return (
    <>
      <div className="bg-brand-paperDim/70 dark:bg-brand-slate/60 border-b border-brand-border dark:border-[#2C4568]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <nav
            aria-label="Trilha de navegação"
            className="flex items-center gap-1.5 text-xs text-[#4C5667] dark:text-brand-blueMuted"
          >
            <Link to="/" className="hover:text-brand-navy dark:hover:text-brand-paper">
              Início
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link to="/livros" className="hover:text-brand-navy dark:hover:text-brand-paper">
              Livros
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <span className="font-semibold text-brand-navy dark:text-brand-goldBright">
              {tagInfo.nome}
            </span>
          </nav>
        </div>
      </div>

      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            <Tag className="w-3.5 h-3.5" />
            Coleção Temática &bull; {livros.length} {livros.length === 1 ? 'obra' : 'obras'}
          </span>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold mt-1.5 text-brand-paper">
            Livros de {tagInfo.nome}
          </h1>
          <p className="text-brand-blueMuted mt-2.5 max-w-3xl text-sm sm:text-base leading-relaxed">
            {tagInfo.descricao ||
              `Seleção de livros didáticos e científicos do Prof. Me. Richard sobre ${tagInfo.nome}.`}
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {livros.map((book, idx) => (
              <BookCard
                key={book.id}
                book={book}
                onSelect={setSelectedBook}
                trackingOrigin={`tema-${tagInfo.slug}`}
                priorityCover={idx < 2}
              />
            ))}
          </div>

          {outrosTemas.length > 1 && (
            <div className="pt-6 border-t border-brand-border dark:border-[#2C4568]">
              <h2 className="font-serif text-lg font-bold text-brand-navy dark:text-brand-paper mb-3">
                Explorar outros temas do catálogo
              </h2>
              <div className="flex flex-wrap gap-2">
                {outrosTemas.map((t) => (
                  <Link
                    key={t.slug}
                    to={`/livros/tema/${encodeURIComponent(t.slug)}`}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                      t.slug === tagInfo.slug
                        ? 'bg-brand-navy text-brand-paper dark:bg-brand-gold dark:text-brand-navy'
                        : 'bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] text-brand-navy dark:text-brand-paper hover:border-brand-gold'
                    }`}
                  >
                    <span>{t.nome}</span>
                    {t.livros_count ? (
                      <span className="font-mono opacity-75">({t.livros_count})</span>
                    ) : null}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <BookDetailModal
        book={selectedBook}
        booksList={livros}
        onSelectBook={setSelectedBook}
        onClose={() => setSelectedBook(null)}
        trackingOrigin={`modal-tema-${tagInfo.slug}`}
      />
    </>
  );
};
