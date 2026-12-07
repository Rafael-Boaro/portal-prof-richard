import React, { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Download,
  Eye,
  FileText,
  GraduationCap,
} from 'lucide-react';
import { BookDetailModal } from '../components/BookDetailModal';
import { formatBytes } from '../components/PdfPreviewModal';
import type { PublicOutletContext } from '../components/PublicLayout';
import { RecommendedBooksBanner } from '../components/RecommendedBooksBanner';
import { portalApi } from '../services/api';
import type { AttachmentItem, PostItem } from '../types/portal';
import { applyClientSeo } from '../utils/seoClient';

export const MaterialDetalhePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { openPdfPreview } = useOutletContext<PublicOutletContext>();

  const [material, setMaterial] = useState<AttachmentItem | null>(null);
  const [relacionados, setRelacionados] = useState<AttachmentItem[]>([]);
  const [recommendedBooks, setRecommendedBooks] = useState<PostItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<PostItem | null>(null);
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
      .materialBySlug(slug)
      .then((res) => {
        if (!active) return;
        const m = res.material;
        setMaterial(m);
        setRelacionados(res.relacionados || []);
        setRecommendedBooks(res.livros_recomendados || []);

        const tipoLabel =
          m.tipo === 'teorico'
            ? 'Material Teórico em PDF'
            : m.tipo === 'lista'
              ? 'Lista de Exercícios em PDF'
              : 'Material Didático em PDF';
        const serieTxt = m.categoria_serie ? `${m.categoria_serie}º Ano EM` : 'Ensino Médio';
        const discTxt = m.categoria_nome || 'Matemática e Física';
        const origin = window.location.origin;
        const path = `/materiais/${encodeURIComponent(m.slug)}`;

        applyClientSeo({
          title: m.seo_title || `${m.nome} (${discTxt} — ${serieTxt}) — Portal Prof. Richard`,
          description:
            m.seo_description ||
            `Baixe grátis ${tipoLabel.toLowerCase()}: ${m.descricao || m.nome} (${discTxt}, ${serieTxt}).`,
          canonicalPath: path,
          ogImage: '/assets/images/og-default.jpg',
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
                  { '@type': 'ListItem', position: 2, name: 'Ensino Médio', item: `${origin}/ensino-medio` },
                  { '@type': 'ListItem', position: 3, name: m.nome, item: `${origin}${path}` },
                ],
              },
              {
                '@type': 'LearningResource',
                name: m.nome,
                description: m.descricao || m.nome,
                url: `${origin}${path}`,
                inLanguage: 'pt-BR',
                isAccessibleForFree: true,
                learningResourceType: tipoLabel,
                educationalLevel: serieTxt,
                about: discTxt,
                encodingFormat: 'application/pdf',
              },
            ],
          },
        });
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
        applyClientSeo({
          title: 'Material não encontrado — Portal Prof. Richard',
          description: 'Materiais gratuitos do Ensino Médio em PDF.',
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
      <section className="py-10 max-w-5xl mx-auto px-4 space-y-6">
        <div className="h-5 w-60 rounded bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
        <div className="h-64 rounded-3xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
      </section>
    );
  }

  if (notFound || !material) {
    return (
      <section className="py-16 text-center max-w-xl mx-auto px-4 space-y-4">
        <FileText className="w-12 h-12 text-brand-gold mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-brand-navy dark:text-brand-paper">
          Material não encontrado
        </h1>
        <p className="text-sm text-[#4C5667] dark:text-brand-blueMuted">
          Este arquivo PDF não foi localizado. Explore todos os materiais gratuitos organizados por série.
        </p>
        <Link
          to="/ensino-medio"
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold text-brand-navy font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Ir para o Ensino Médio
        </Link>
      </section>
    );
  }

  const tipoLabel =
    material.tipo === 'teorico'
      ? 'Material Teórico'
      : material.tipo === 'lista'
        ? 'Lista de Exercícios'
        : 'Material Complementar';

  return (
    <>
      <div className="bg-brand-paperDim/70 dark:bg-brand-slate/60 border-b border-brand-border dark:border-[#2C4568]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <nav
            aria-label="Trilha de navegação"
            className="flex items-center gap-1.5 text-xs text-[#4C5667] dark:text-brand-blueMuted min-w-0"
          >
            <Link to="/" className="hover:text-brand-navy dark:hover:text-brand-paper shrink-0">
              Início
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <Link
              to={material.categoria_serie ? `/ensino-medio?serie=${material.categoria_serie}` : '/ensino-medio'}
              className="hover:text-brand-navy dark:hover:text-brand-paper shrink-0"
            >
              {material.categoria_serie ? `${material.categoria_serie}º Ano EM` : 'Ensino Médio'}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
            <span className="font-semibold text-brand-navy dark:text-brand-goldBright truncate">
              {material.nome}
            </span>
          </nav>
        </div>
      </div>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
          <article className="rounded-3xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-8 shadow-editorial space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-goldSoft text-brand-goldDeep dark:bg-brand-ink dark:text-brand-goldBright">
                <FileText className="w-3.5 h-3.5" />
                {tipoLabel}
              </span>
              {material.categoria_nome && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-blueSoft text-brand-royal dark:bg-brand-ink dark:text-brand-blueMuted">
                  <GraduationCap className="w-3.5 h-3.5" />
                  {material.categoria_nome}
                  {material.categoria_serie ? ` • ${material.categoria_serie}º Ano` : ''}
                </span>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-mono bg-brand-paperDim dark:bg-brand-ink text-[#5B6475] dark:text-brand-blueMuted">
                {formatBytes(material.tamanho)} &bull; {material.downloads} downloads
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-navy dark:text-brand-paper leading-tight break-words">
                {material.nome}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#364152] dark:text-[#D5DEE9] leading-relaxed break-words">
                {material.descricao ||
                  `Material pedagógico gratuito de ${material.categoria_nome || 'Matemática e Física'} elaborado pelo Prof. Me. Richard.`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <a
                href={material.download_url}
                onClick={() =>
                  setMaterial((prev) => (prev ? { ...prev, downloads: prev.downloads + 1 } : prev))
                }
                className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-sm shadow-sm transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                Baixar PDF gratuito
              </a>

              <button
                type="button"
                onClick={() => openPdfPreview(material)}
                className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink hover:border-brand-royal dark:hover:border-brand-goldBright text-brand-navy dark:text-brand-paper font-bold text-sm transition-colors"
              >
                <Eye className="w-4 h-4 text-brand-royal dark:text-brand-goldBright shrink-0" />
                Visualizar no navegador
              </button>
            </div>
          </article>

          {recommendedBooks.length > 0 && (
            <RecommendedBooksBanner
              books={recommendedBooks}
              heading="Livro recomendado para aprofundar este assunto"
              subtitle="Combine os PDFs gratuitos com questões resolvidas passo a passo e teoria completa do Prof. Richard."
              onSelectBook={setSelectedBook}
              trackingOrigin="pagina-material-cross-sell"
            />
          )}

          {relacionados.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-navy dark:text-brand-paper flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-brand-royal dark:text-brand-goldBright" />
                Outros materiais de {material.categoria_nome || 'estudo'}
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {relacionados.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/materiais/${encodeURIComponent(rel.slug)}`}
                    className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] hover:border-brand-gold p-4 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-brand-navy dark:text-brand-paper truncate">
                        {rel.nome}
                      </p>
                      <p className="text-xs text-[#5B6475] dark:text-brand-blueMuted mt-0.5 font-mono">
                        {rel.tipo === 'teorico' ? 'Teoria' : 'Lista'} &bull; {formatBytes(rel.tamanho)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-brand-goldDeep dark:text-brand-goldBright shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <BookDetailModal
        book={selectedBook}
        booksList={recommendedBooks}
        onSelectBook={setSelectedBook}
        onClose={() => setSelectedBook(null)}
        trackingOrigin="modal-material"
      />
    </>
  );
};
