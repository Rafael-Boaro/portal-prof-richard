import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { ADMIN_SLUG } from '../../services/api';

export const AdminLayout: React.FC = () => {
  const { admin, checked, botFeatureEnabled, refreshSession, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';

    if (!checked) {
      refreshSession().then((u) => {
        if (!u) navigate(`/${ADMIN_SLUG}`, { replace: true });
      });
    } else if (!admin) {
      navigate(`/${ADMIN_SLUG}`, { replace: true });
    }
  }, [checked, admin, refreshSession, navigate]);

  const handleLogout = async () => {
    await logout();
    notify('Sessão encerrada com segurança.');
    navigate('/', { replace: true });
  };

  if (!checked || !admin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <p className="text-sm font-mono animate-pulse">Verificando sessão...</p>
      </div>
    );
  }

  const navItems = [
    { to: `/${ADMIN_SLUG}/visao-geral`, label: 'Visão Geral', icon: LayoutDashboard },
    { to: `/${ADMIN_SLUG}/posts`, label: 'Publicações', icon: BookOpen },
    { to: `/${ADMIN_SLUG}/anexos`, label: 'Materiais PDF', icon: FileText },
    { to: `/${ADMIN_SLUG}/categorias`, label: 'Categorias', icon: FolderTree },
    { to: `/${ADMIN_SLUG}/mensagens`, label: 'Mensagens', icon: Mail },
    ...(botFeatureEnabled
      ? [{ to: `/${ADMIN_SLUG}/assistente`, label: 'Assistente', icon: Bot }]
      : []),
    { to: `/${ADMIN_SLUG}/configuracoes`, label: 'Configurações & SEO', icon: Settings },
    { to: `/${ADMIN_SLUG}/admins`, label: 'Administradores', icon: Shield },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <p className="font-serif font-bold text-lg text-white">Gestão do Acervo</p>
          <p className="text-xs text-slate-400 truncate max-w-[180px]">{admin.nome}</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Fechar barra lateral"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu de gestão">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <ExternalLink className="w-4 h-4 text-amber-400" />
          Abrir Portal Público
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-red-300 hover:bg-red-500/15 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Encerrar Sessão
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-slate-900 border-r border-slate-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-slate-900 border-r border-slate-800 h-full">{SidebarContent}</div>
          <div className="flex-1 bg-black/60" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-clip">
        <header className="lg:hidden h-14 px-3 sm:px-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 shrink-0"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif font-semibold text-white truncate">Gestão do Acervo</span>
          <span className="text-xs text-slate-400 truncate max-w-[96px] shrink-0">{admin.nome}</span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
