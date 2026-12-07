import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText, Sparkles } from 'lucide-react';

interface HomeHeroSectionProps {
  booksCount: number;
  pdfsCount: number;
}

/**
 * Hero editorial compacto (máx. ~260px no celular e ~340px no desktop),
 * sem imagens pesadas, garantindo que a vitrine de livros apareça já na 1ª dobra móvel.
 */
export const HomeHeroSection: React.FC<HomeHeroSectionProps> = ({
  booksCount,
  pdfsCount,
}) => (
  <section className="relative overflow-hidden bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30">
    {/* Textura geométrica sutil em CSS puro (zero peso de rede) */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-[0.07]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 25%, #D9AE4E 1px, transparent 1px), radial-gradient(circle at 80% 75%, #95B9DF 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    />

    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
      <div className="max-w-3xl">
        <div className="inline-flex items-start sm:items-center gap-1.5 px-3 py-1.5 sm:py-1 rounded-2xl sm:rounded-full bg-[#1E3659] border border-brand-gold/40 text-[11px] font-semibold text-brand-goldBright mb-3 max-w-full leading-snug">
          <Sparkles className="w-3 h-3 shrink-0 mt-0.5 sm:mt-0" />
          <span className="break-words">
            Prof. Me. Richard &bull; Matemática, Física &amp; Computação Algébrica
          </span>
        </div>

        <h1 className="font-serif text-[1.5rem] sm:text-3xl lg:text-[2.4rem] font-bold leading-[1.2] tracking-tight text-brand-paper break-words">
          Livros didáticos e materiais para dominar{' '}
          <span className="chalk-underline text-brand-goldBright">Matemática e Física</span>
        </h1>

        <p className="mt-2.5 sm:mt-3 text-xs sm:text-base text-brand-blueMuted leading-relaxed max-w-2xl">
          Coleções autorais para a Prova Paulista, Cálculo e software MAXIMA, além de listas e resumos gratuitos para o Ensino Médio.
        </p>

        <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
          <Link
            to="/livros"
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs sm:text-sm shadow-md motion-safe:hover:-translate-y-0.5 transition-all"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Ver livros{booksCount > 0 ? ` (${booksCount})` : ''}</span>
          </Link>

          <Link
            to="/ensino-medio"
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-brand-gold/45 hover:border-brand-goldBright bg-[#182F50]/70 hover:bg-[#1E3659] text-brand-paper font-semibold text-xs sm:text-sm transition-colors"
          >
            <FileText className="w-4 h-4 text-brand-goldBright shrink-0" />
            <span>Materiais gratuitos{pdfsCount > 0 ? ` (${pdfsCount} PDFs)` : ''}</span>
          </Link>
        </div>
      </div>
    </div>
  </section>
);
