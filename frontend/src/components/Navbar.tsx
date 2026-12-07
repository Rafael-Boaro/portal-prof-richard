import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookOpen, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { getResponsiveImageProps } from '../utils/responsiveImages';

interface NavbarProps {
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Início', end: true },
  { to: '/livros', label: 'Livros' },
  { to: '/ensino-medio', label: 'Ensino Médio' },
  { to: '/curiosidades', label: 'Matemágicas' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/contato', label: 'Contato' },
];

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const logoImg = getResponsiveImageProps('/assets/images/logo.png', '40px', 256, 144);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  return (
    <header className="sticky top-0 z-40 bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/35 shadow-md">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        <Link
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 group min-w-0 shrink min-h-[44px]"
          aria-label="Portal Prof. Richard — Página inicial"
        >
          <div className="w-9 h-9 rounded-xl bg-[#1E3659] border border-brand-gold/40 p-1 flex items-center justify-center shrink-0 group-hover:border-brand-goldBright transition-colors">
            <picture className="w-full h-full flex items-center justify-center">
              {logoImg.webpSrcSet && (
                <source type="image/webp" srcSet={logoImg.webpSrcSet} sizes="36px" />
              )}
              <img
                src={logoImg.src}
                alt=""
                aria-hidden="true"
                width={36}
                height={20}
                className="w-full h-full object-contain"
              />
            </picture>
          </div>
          <div className="flex flex-col leading-none min-w-0">
            <span className="font-serif font-semibold text-base sm:text-lg text-brand-paper tracking-tight truncate">
              Prof. <span className="text-brand-goldBright">Richard</span>
            </span>
            <span className="text-[10px] uppercase tracking-widest text-brand-blueMuted hidden sm:block truncate">
              Livros &amp; Ensino Médio
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `min-h-[40px] inline-flex items-center px-2.5 xl:px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-brand-gold text-brand-navy font-bold shadow-sm'
                    : 'text-[#F8F5EE] hover:text-white hover:bg-[#1E3659]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Link
            to="/livros"
            className="hidden sm:inline-flex lg:hidden xl:inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-gold hover:bg-brand-goldBright text-brand-navy font-extrabold text-xs whitespace-nowrap transition-colors shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Ver livros</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSearch();
            }}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center gap-2 px-0 md:px-3 py-1.5 rounded-full bg-[#1E3659] hover:bg-[#27446E] border border-[#32517E] text-[#F4EFE4] text-xs sm:text-sm whitespace-nowrap transition-colors"
            aria-label="Pesquisar livros e materiais (Ctrl+K)"
          >
            <Search className="w-4 h-4 text-brand-goldBright" />
            <span className="hidden md:inline">Buscar</span>
            <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-brand-ink rounded text-brand-blueMuted border border-[#32517E]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-full bg-[#1E3659] hover:bg-[#27446E] border border-[#32517E] text-[#F4EFE4] transition-colors"
            aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-brand-goldBright" />
            ) : (
              <Moon className="w-4 h-4 text-brand-blueMuted" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-brand-paper hover:bg-[#1E3659] transition-colors"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="lg:hidden border-t border-brand-gold/25 bg-brand-navy dark:bg-brand-ink px-4 py-3 space-y-1"
          aria-label="Navegação móvel completa"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-gold text-brand-navy font-bold'
                    : 'text-[#F8F5EE] hover:bg-[#1E3659]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/busca"
            className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-sm font-medium text-brand-goldBright hover:bg-[#1E3659]"
          >
            Pesquisa Avançada
          </Link>
        </nav>
      )}
    </header>
  );
};
