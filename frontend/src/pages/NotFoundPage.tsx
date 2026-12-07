import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Compass, Search } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <section className="py-20 sm:py-28 px-4">
      <div className="mx-auto max-w-xl text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-goldSoft dark:bg-brand-slate border border-brand-gold/40 text-brand-goldDeep dark:text-brand-goldBright mb-6">
          <Compass className="w-8 h-8" />
        </div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-royal dark:text-brand-blueMuted">
          Erro 404
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-navy dark:text-brand-paper mt-2">
          Página não encontrada
        </h1>
        <p className="text-sm sm:text-base text-[#4C5667] dark:text-brand-blueMuted mt-4 leading-relaxed">
          O endereço acessado não existe ou foi movido. Utilize os atalhos abaixo para retornar aos
          materiais de estudo e publicações do Prof. Richard.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Início
          </Link>
          <Link
            to="/ensino-medio"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate text-brand-navy dark:text-brand-paper hover:border-brand-gold font-semibold text-sm transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            Ensino Médio (PDFs)
          </Link>
          <Link
            to="/busca"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-ivory dark:bg-brand-slate text-brand-navy dark:text-brand-paper hover:border-brand-gold font-semibold text-sm transition-colors"
          >
            <Search className="w-4 h-4" />
            Buscar Materiais
          </Link>
        </div>
      </div>
    </section>
  );
};
