import React from 'react';
import { NavLink } from 'react-router-dom';
import { BookOpen, FileText, Home, Search, Sparkles } from 'lucide-react';

interface MobileBottomNavProps {
  onOpenSearch: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenSearch }) => {
  return (
    <nav
      aria-label="Navegação rápida móvel"
      className="lg:hidden fixed bottom-0 left-0 right-0 w-full max-w-full overflow-hidden z-30 bg-brand-navy/95 dark:bg-brand-ink/95 backdrop-blur-md border-t border-brand-gold/30 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-8px_rgba(14,30,54,0.45)]"
    >
      <div className="grid grid-cols-5 max-w-lg mx-auto w-full">
        {[
          { to: '/', label: 'Início', icon: Home, end: true },
          { to: '/livros', label: 'Livros', icon: BookOpen },
          { to: '/ensino-medio', label: 'PDFs EM', icon: FileText },
          { to: '/curiosidades', label: 'Truques', icon: Sparkles },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `min-w-0 min-h-[54px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-brand-goldBright'
                    : 'text-[#C8D6E6] hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={onOpenSearch}
          className="min-w-0 min-h-[54px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold text-[#C8D6E6] hover:text-brand-goldBright transition-colors"
          aria-label="Abrir busca rápida"
        >
          <Search className="w-4 h-4 shrink-0" />
          <span className="truncate max-w-full">Buscar</span>
        </button>
      </div>
    </nav>
  );
};
