import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from './components/PublicLayout';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { useAnalyticsTracker } from './hooks/useAnalyticsTracker';
import { HomePage } from './pages/HomePage';
import { LivroDetalhePage } from './pages/LivroDetalhePage';
import { LivrosPage } from './pages/LivrosPage';
import { ADMIN_SLUG } from './services/api';
import { applyClientSeo } from './utils/seoClient';

// Code-splitting de rotas secundárias e de todo o painel administrativo
const EnsinoMedioPage = lazy(() =>
  import('./pages/EnsinoMedioPage').then((m) => ({ default: m.EnsinoMedioPage }))
);
const MaterialDetalhePage = lazy(() =>
  import('./pages/MaterialDetalhePage').then((m) => ({ default: m.MaterialDetalhePage }))
);
const LivrosTemaPage = lazy(() =>
  import('./pages/LivrosTemaPage').then((m) => ({ default: m.LivrosTemaPage }))
);
const CuriosidadesPage = lazy(() =>
  import('./pages/CuriosidadesPage').then((m) => ({ default: m.CuriosidadesPage }))
);
const SobrePage = lazy(() =>
  import('./pages/SobrePage').then((m) => ({ default: m.SobrePage }))
);
const ContatoPage = lazy(() =>
  import('./pages/ContatoPage').then((m) => ({ default: m.ContatoPage }))
);
const BuscaPage = lazy(() =>
  import('./pages/BuscaPage').then((m) => ({ default: m.BuscaPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const PrivacidadePage = lazy(() =>
  import('./pages/PrivacidadePage').then((m) => ({ default: m.PrivacidadePage }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminPostsPage = lazy(() =>
  import('./pages/admin/AdminPostsPage').then((m) => ({ default: m.AdminPostsPage }))
);
const AdminPostFormPage = lazy(() =>
  import('./pages/admin/AdminPostFormPage').then((m) => ({ default: m.AdminPostFormPage }))
);
const AdminAnexosPage = lazy(() =>
  import('./pages/admin/AdminAnexosPage').then((m) => ({ default: m.AdminAnexosPage }))
);
const AdminCategoriasPage = lazy(() =>
  import('./pages/admin/AdminCategoriasPage').then((m) => ({ default: m.AdminCategoriasPage }))
);
const AdminMensagensPage = lazy(() =>
  import('./pages/admin/AdminMensagensPage').then((m) => ({ default: m.AdminMensagensPage }))
);
const AdminAdminsPage = lazy(() =>
  import('./pages/admin/AdminAdminsPage').then((m) => ({ default: m.AdminAdminsPage }))
);
const AdminConfiguracoesPage = lazy(() =>
  import('./pages/admin/AdminConfiguracoesPage').then((m) => ({ default: m.AdminConfiguracoesPage }))
);
const AdminAssistentePage = lazy(() =>
  import('./pages/admin/AdminAssistentePage').then((m) => ({ default: m.AdminAssistentePage }))
);

const PUBLIC_SEO: Record<string, { title: string; description: string; crumb?: string }> = {
  '/': {
    title: 'Livros & Materiais de Matemática e Física — Prof. Me. Richard',
    description:
      'Conheça os livros autorais do Prof. Me. Richard (Prova Paulista, Cálculo, Geometria Analítica, MAXIMA e Matemágicas) e baixe listas gratuitas em PDF.',
  },
  '/livros': {
    title: 'Livros do Prof. Me. Richard — Prova Paulista, Cálculo e MAXIMA',
    description:
      'Vitrine completa de livros didáticos e científicos do Prof. Me. Richard com links oficiais de compra na Amazon e outras lojas.',
    crumb: 'Livros',
  },
  '/ensino-medio': {
    title: 'Materiais em PDF para o Ensino Médio — Portal Prof. Richard',
    description:
      'Listas de exercícios e resumos teóricos gratuitos de Matemática e Física para o 1º, 2º e 3º ano do Ensino Médio.',
    crumb: 'Ensino Médio',
  },
  '/curiosidades': {
    title: 'Matemágicas & Curiosidades Matemáticas — Portal Prof. Richard',
    description:
      'Truques algébricos interativos, paradoxos numéricos e curiosidades matemáticas explicadas passo a passo.',
    crumb: 'Curiosidades',
  },
  '/sobre': {
    title: 'Sobre o Prof. Me. Richard — Formação, Obras e Trajetória',
    description:
      'Mestre em Educação (UNIARA), docente na Etec e UNIP desde 2001 e autor de livros de Matemática, Física e software MAXIMA.',
    crumb: 'Sobre',
  },
  '/contato': {
    title: 'Fale com o Professor Richard — Portal Prof. Richard',
    description:
      'Entre em contato com o Prof. Me. Richard para dúvidas sobre livros, listas de exercícios ou convites acadêmicos.',
    crumb: 'Contato',
  },
  '/busca': {
    title: 'Pesquisar Livros e Materiais em PDF — Portal Prof. Richard',
    description:
      'Pesquisa integrada em livros autorais, listas de exercícios e materiais teóricos de Matemática e Física.',
    crumb: 'Busca',
  },
  '/privacidade': {
    title: 'Privacidade e Estatísticas Anônimas — Portal Prof. Richard',
    description:
      'Saiba como o Portal Prof. Richard mede visitas de forma anônima, sem cookies de rastreamento e sem identificar pessoas.',
    crumb: 'Privacidade',
  },
};

const RouteFallback: React.FC = () => (
  <div className="py-16 px-4 max-w-5xl mx-auto">
    <div className="h-8 w-56 rounded-xl bg-brand-paperDim dark:bg-brand-slate animate-pulse mb-4" />
    <div className="h-44 rounded-2xl bg-brand-paperDim dark:bg-brand-slate animate-pulse" />
  </div>
);

const RouteMetadata: React.FC = () => {
  const { pathname, search } = useLocation();
  useAnalyticsTracker();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    const isAdm = pathname === `/${ADMIN_SLUG}` || pathname.startsWith(`/${ADMIN_SLUG}/`);
    if (isAdm) {
      applyClientSeo({
        title: pathname === `/${ADMIN_SLUG}` ? 'Acesso — Portal' : 'Gestão do Acervo — Portal',
        description: 'Área restrita de gestão do acervo.',
        canonicalPath: null,
        robots: 'noindex, nofollow, noarchive',
        jsonLd: null,
      });
      return;
    }

    if (pathname.startsWith('/livros/') || pathname.startsWith('/materiais/')) {
      return;
    }

    const meta = PUBLIC_SEO[pathname];
    const origin = window.location.origin;

    if (!meta) {
      applyClientSeo({
        title: 'Página não encontrada — Portal Prof. Richard',
        description: 'Conteúdo não localizado no Portal Prof. Richard.',
        canonicalPath: null,
        robots: 'noindex, follow',
        jsonLd: null,
      });
      return;
    }

    const graph: Array<Record<string, unknown>> = [
      {
        '@type': 'Organization',
        name: 'Portal Prof. Richard',
        url: `${origin}/`,
        logo: `${origin}/assets/images/logo.png`,
      },
    ];

    if (meta.crumb) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: meta.crumb, item: `${origin}${pathname}` },
        ],
      });
    }

    applyClientSeo({
      title: meta.title,
      description: meta.description,
      canonicalPath: pathname,
      robots: pathname === '/busca' ? 'noindex, follow' : 'index, follow',
      ogType: 'website',
      ogImage: '/assets/images/og-default.jpg',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    });
  }, [pathname, search]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <RouteMetadata />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="livros" element={<LivrosPage />} />
                  <Route path="livros/tema/:tag" element={<LivrosTemaPage />} />
                  <Route path="livros/:slug" element={<LivroDetalhePage />} />
                  <Route path="ensino-medio" element={<EnsinoMedioPage />} />
                  <Route path="materiais/:slug" element={<MaterialDetalhePage />} />
                  <Route path="curiosidades" element={<CuriosidadesPage />} />
                  <Route path="sobre" element={<SobrePage />} />
                  <Route path="contato" element={<ContatoPage />} />
                  <Route path="busca" element={<BuscaPage />} />
                  <Route path="privacidade" element={<PrivacidadePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                <Route path={`/${ADMIN_SLUG}`} element={<AdminLoginPage />} />
                <Route path={`/${ADMIN_SLUG}`} element={<AdminLayout />}>
                  <Route path="visao-geral" element={<AdminDashboardPage />} />
                  <Route
                    path="painel"
                    element={<Navigate to={`/${ADMIN_SLUG}/visao-geral`} replace />}
                  />
                  <Route path="posts" element={<AdminPostsPage />} />
                  <Route path="posts/novo" element={<AdminPostFormPage />} />
                  <Route path="posts/:id/editar" element={<AdminPostFormPage />} />
                  <Route path="anexos" element={<AdminAnexosPage />} />
                  <Route path="categorias" element={<AdminCategoriasPage />} />
                  <Route path="mensagens" element={<AdminMensagensPage />} />
                  <Route path="assistente" element={<AdminAssistentePage />} />
                  <Route path="configuracoes" element={<AdminConfiguracoesPage />} />
                  <Route path="admins" element={<AdminAdminsPage />} />
                  <Route
                    path="*"
                    element={<Navigate to={`/${ADMIN_SLUG}/visao-geral`} replace />}
                  />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
