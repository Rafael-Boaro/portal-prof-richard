import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, Briefcase, GraduationCap, Quote, Sparkles, X } from 'lucide-react';
import { SCIENTISTS, type Scientist } from '../data/scientistsData';
import { getResponsiveImageProps } from '../utils/responsiveImages';

export const SobrePage: React.FC = () => {
  const [selectedScientist, setSelectedScientist] = useState<Scientist | null>(null);
  const profImg = getResponsiveImageProps('/assets/images/professor.jpeg', '192px', 1280, 576);

  useEffect(() => {
    if (!selectedScientist) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedScientist(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedScientist]);

  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-12 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8 md:gap-12">
          <div className="shrink-0">
            <picture>
              {profImg.webpSrcSet && (
                <source type="image/webp" srcSet={profImg.webpSrcSet} sizes="192px" />
              )}
              <img
                src={profImg.src}
                alt="Professor Me. Richard"
                width={192}
                height={192}
                className="w-32 h-32 sm:w-44 sm:h-44 rounded-full object-cover border-4 border-brand-gold shadow-2xl"
              />
            </picture>
          </div>
          <div className="text-center md:text-left min-w-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E3659] border border-brand-gold/35 text-xs font-semibold text-brand-goldBright mb-4">
              <Award className="w-3.5 h-3.5" />
              Perfil Acadêmico &amp; Trajetória
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-brand-paper">
              Prof. Me. Richard
            </h1>
            <p className="mt-4 text-brand-blueMuted text-base sm:text-lg leading-relaxed max-w-2xl">
              Professor desde 2001 dedicado ao ensino da Matemática e da Física. Mestre em Educação,
              pesquisador e autor de livros que integram raciocínio lógico, preparação para exames e
              computação algébrica com o software MAXIMA.
            </p>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            <article className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-7 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-brand-blueSoft text-brand-royal dark:bg-brand-ink dark:text-brand-goldBright flex items-center justify-center mb-5">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-4">
                Formação Acadêmica
              </h2>
              <ul className="space-y-2.5 text-sm text-[#434D5E] dark:text-[#D5DEE9]">
                <li>
                  <strong className="text-brand-navy dark:text-brand-paper">Mestrado em Educação</strong> — UNIARA (2018)
                </li>
                <li>
                  <strong className="text-brand-navy dark:text-brand-paper">Especialização em Educação</strong> — IFSP (2022)
                </li>
                <li>
                  <strong className="text-brand-navy dark:text-brand-paper">Especialização em Matemática</strong> — UNIFEG (2000)
                </li>
                <li>
                  <strong className="text-brand-navy dark:text-brand-paper">Administração e Finanças</strong> — UNINTER (2015)
                </li>
                <li>
                  <strong className="text-brand-navy dark:text-brand-paper">Licenciaturas</strong> em Matemática, Pedagogia e Física
                </li>
              </ul>
            </article>

            <article className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-7 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-brand-goldSoft text-brand-goldDeep dark:bg-brand-ink dark:text-brand-goldBright flex items-center justify-center mb-5">
                <Briefcase className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-4">
                Atuação Docente
              </h2>
              <ul className="space-y-2.5 text-sm text-[#434D5E] dark:text-[#D5DEE9]">
                <li>
                  Mais de <strong className="text-brand-navy dark:text-brand-paper">20 anos de experiência</strong> em sala de aula (desde 2001)
                </li>
                <li>Ensino Fundamental, Ensino Médio regular e Técnico Integrado</li>
                <li>
                  Professor na <strong className="text-brand-navy dark:text-brand-paper">Etec Prof. Rodolpho José Del Guerra</strong> (Centro Paula Souza)
                </li>
                <li>
                  Docente no Ensino Superior (<strong className="text-brand-navy dark:text-brand-paper">Universidade Paulista — UNIP</strong>)
                </li>
                <li>Preparação estratégica para ENEM, vestibulares e Prova Paulista</li>
              </ul>
            </article>

            <article className="md:col-span-2 lg:col-span-1 rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-7 shadow-sm flex flex-col">
              <div className="w-11 h-11 rounded-xl bg-brand-sageSoft text-brand-teal dark:bg-brand-ink dark:text-[#8EC9B1] flex items-center justify-center mb-5">
                <BookOpen className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-4">
                Obras &amp; Pesquisa
              </h2>
              <p className="text-sm text-[#434D5E] dark:text-[#D5DEE9] leading-relaxed flex-1">
                Autor de livros publicados com foco no uso pedagógico do software computacional{' '}
                <strong>MAXIMA</strong> (álgebra simbólica, cálculo e gráficos), além de coletâneas
                comentadas para a Prova Paulista e obras de divulgação científica.
              </p>
              <Link
                to="/livros"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-royal dark:text-brand-goldBright hover:underline"
              >
                Explorar catálogo de livros →
              </Link>
            </article>
          </div>

          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-royal dark:text-brand-goldBright">
                <Sparkles className="w-3.5 h-3.5 text-brand-goldDeep dark:text-brand-goldBright" />
                Inspiração Científica
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-brand-navy dark:text-brand-paper mt-1">
                Pais da Física
              </h2>
              <p className="text-sm sm:text-base text-[#4C5667] dark:text-[#C5D1E0] mt-2">
                Pioneiros que transformaram nossa compreensão sobre o universo. Toque em qualquer cientista para ler a biografia completa.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {SCIENTISTS.map((s) => {
                const sciImg = getResponsiveImageProps(
                  s.image,
                  '(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 280px'
                );
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedScientist(s)}
                    className="group text-left rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] overflow-hidden shadow-sm hover:shadow-editorial hover:border-brand-gold motion-safe:hover:-translate-y-1 transition-all flex flex-col"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-brand-paperDim dark:bg-brand-ink">
                      <picture>
                        {sciImg.webpSrcSet && (
                          <source
                            type="image/webp"
                            srcSet={sciImg.webpSrcSet}
                            sizes={sciImg.sizes}
                          />
                        )}
                        <img
                          src={sciImg.src}
                          alt={s.name}
                          width={sciImg.width}
                          height={sciImg.height}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover object-top motion-safe:group-hover:scale-105 motion-safe:transition-transform motion-safe:duration-500"
                        />
                      </picture>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <span className="font-mono text-[11px] text-brand-royal dark:text-brand-blueMuted font-semibold">
                        {s.years}
                      </span>
                      <h3 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mt-1">
                        {s.name}
                      </h3>
                      <p className="text-xs text-[#4C5667] dark:text-[#C5D1E0] mt-2 leading-relaxed flex-1">
                        {s.summary}
                      </p>
                      <span className="mt-4 text-xs font-semibold text-brand-goldDeep dark:text-brand-goldBright group-hover:underline">
                        Ler biografia →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {selectedScientist && (
        <div
          className="fixed inset-0 z-50 bg-[#0E1E36]/80 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedScientist(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="scientist-title"
        >
          <div className="bg-brand-ivory dark:bg-brand-slate max-w-2xl w-full max-h-[92dvh] rounded-t-3xl sm:rounded-2xl border border-brand-border dark:border-[#2C4568] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 sm:px-6 py-3 border-b border-brand-border dark:border-[#2C4568] bg-brand-paper/90 dark:bg-brand-ink/90 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-royal dark:text-brand-goldBright truncate">
                Biografia &bull; {selectedScientist.name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedScientist(null)}
                className="min-w-[44px] min-h-[44px] -my-1 -mr-2 flex items-center justify-center rounded-full bg-brand-paperDim dark:bg-brand-slate text-brand-navy dark:text-brand-paper border border-brand-border dark:border-[#2C4568] hover:bg-brand-gold hover:text-brand-navy transition-colors shrink-0"
                aria-label="Fechar biografia"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto grid sm:grid-cols-[190px,1fr] gap-5 sm:gap-6 p-5 sm:p-8 flex-1">
              <div className="max-w-[180px] sm:max-w-none mx-auto sm:mx-0 w-full">
                <img
                  src={selectedScientist.image}
                  alt={selectedScientist.name}
                  className="w-full aspect-square object-cover object-top rounded-2xl border border-brand-border dark:border-[#2C4568] shadow-md"
                />
                <p className="font-mono text-xs text-center text-[#5B6475] dark:text-brand-blueMuted mt-2">
                  {selectedScientist.years}
                </p>
              </div>

              <div>
                <h2 id="scientist-title" className="font-serif text-2xl font-bold text-brand-navy dark:text-brand-paper">
                  {selectedScientist.name}
                </h2>
                <blockquote className="mt-3 pl-3 border-l-2 border-brand-gold text-xs italic text-[#4C5667] dark:text-[#D5DEE9] flex gap-2">
                  <Quote className="w-4 h-4 text-brand-gold shrink-0" />
                  <span>{selectedScientist.quote}</span>
                </blockquote>
                <p className="mt-4 text-sm text-[#364152] dark:text-[#D5DEE9] leading-relaxed">
                  {selectedScientist.bio}
                </p>
                <div className="mt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6A7385] dark:text-brand-blueMuted mb-2">
                    Principais contribuições
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedScientist.contributions.map((c) => (
                      <span
                        key={c}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-brand-paperDim dark:bg-brand-ink text-brand-navy dark:text-brand-paper border border-brand-border dark:border-[#2C4568]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
