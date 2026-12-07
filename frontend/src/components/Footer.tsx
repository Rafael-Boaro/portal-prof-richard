import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Mail, MapPin } from 'lucide-react';
import { ADMIN_SLUG } from '../services/api';
import { getResponsiveImageProps } from '../utils/responsiveImages';

export const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  const logoImg = getResponsiveImageProps('/assets/images/logo.png', '40px', 256, 144);

  return (
    <footer className="bg-brand-navy dark:bg-brand-ink text-[#D7CFC0] border-t border-brand-gold/30 mt-auto pb-16 lg:pb-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#1E3659] border border-brand-gold/40 p-1.5 flex items-center justify-center">
                <picture className="w-full h-full flex items-center justify-center">
                  {logoImg.webpSrcSet && (
                    <source type="image/webp" srcSet={logoImg.webpSrcSet} sizes="40px" />
                  )}
                  <img
                    src={logoImg.src}
                    alt="Logo Prof. Richard"
                    width={40}
                    height={22}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain"
                  />
                </picture>
              </div>
              <div>
                <p className="font-serif text-lg font-semibold text-brand-paper">
                  Portal Prof. Richard
                </p>
                <p className="text-xs text-brand-goldBright">Matemática, Física &amp; Educação</p>
              </div>
            </div>
            <p className="text-sm text-brand-blueMuted leading-relaxed max-w-md">
              Repositório gratuito de listas de exercícios, notas teóricas, livros autorais e
              curiosidades matemáticas para estudantes do Ensino Médio, Ensino Técnico e vestibulandos.
              Acesso 100% livre, sem necessidade de cadastro.
            </p>
          </div>

          <nav aria-label="Links rápidos do rodapé">
            <h3 className="text-sm font-semibold text-brand-paper uppercase tracking-wider mb-4">
              Navegação
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { to: '/livros', label: 'Livros do Prof. Richard' },
                { to: '/ensino-medio', label: 'Ensino Médio (PDFs)' },
                { to: '/curiosidades', label: 'Matemágicas' },
                { to: '/sobre', label: 'Sobre o Professor' },
                { to: '/busca', label: 'Buscar Materiais' },
                { to: '/contato', label: 'Fale com o Professor' },
                { to: '/privacidade', label: 'Privacidade' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex items-center gap-1.5 text-brand-blueMuted hover:text-brand-goldBright transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-brand-goldBright" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-semibold text-brand-paper uppercase tracking-wider mb-4">
              Contato
            </h3>
            <ul className="space-y-3 text-sm text-brand-blueMuted">
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-brand-goldBright shrink-0 mt-0.5" />
                <a
                  href="mailto:didaticamaxima@gmail.com"
                  className="hover:text-brand-paper transition-colors break-all"
                >
                  didaticamaxima@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-goldBright shrink-0 mt-0.5" />
                <span>
                  Etec Prof. Rodolpho José Del Guerra
                  <br />
                  <span className="text-xs text-[#9DB3CF]">Centro Paula Souza &bull; UNIP</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 pt-6 border-t border-[#28436A] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-[#9DB3CF] text-center sm:text-left">
          <p>&copy; {year} Professor Richard. Todos os direitos reservados.</p>
          <p className="text-center">
            Projeto educacional originado na Etec Prof. Rodolpho José Del Guerra
          </p>
          <Link
            to={`/${ADMIN_SLUG}`}
            aria-label="Acervo editorial"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#88A0C0]/65 hover:text-brand-goldBright focus-visible:text-brand-goldBright transition-colors shrink-0"
          >
            <BookOpen className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </footer>
  );
};
