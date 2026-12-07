import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { CommandSearchModal } from './CommandSearchModal';
import { PdfPreviewModal } from './PdfPreviewModal';
import { VLibrasWidget } from './VLibrasWidget';
import { isOfflineDemoMode, portalApi } from '../services/api';
import type { AttachmentItem } from '../types/portal';

const AssistenteWidget = lazy(() =>
  import('./AssistenteWidget').then((m) => ({ default: m.AssistenteWidget }))
);

export interface PublicOutletContext {
  openPdfPreview: (item: AttachmentItem) => void;
  openSearchModal: () => void;
}

export const PublicLayout: React.FC = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [previewPdf, setPreviewPdf] = useState<AttachmentItem | null>(null);
  const [offlineBanner, setOfflineBanner] = useState(false);
  const [botEnabled, setBotEnabled] = useState(false);
  const [botReadyToMount, setBotReadyToMount] = useState(false);

  useEffect(() => {
    portalApi
      .bootstrap()
      .then((res) => {
        setOfflineBanner(isOfflineDemoMode());
        setBotEnabled(Boolean(res.assistente?.ativo));
      })
      .catch(() => {
        setOfflineBanner(true);
        setBotEnabled(false);
      });
  }, []);

  // Carrega o chunk do Assistente apenas em tempo ocioso e somente se ativo=true
  useEffect(() => {
    if (!botEnabled) {
      setBotReadyToMount(false);
      return;
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setBotReadyToMount(true), { timeout: 2000 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setBotReadyToMount(true), 1200);
    return () => window.clearTimeout(timer);
  }, [botEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const ctx: PublicOutletContext = {
    openPdfPreview: (item) => setPreviewPdf(item),
    openSearchModal: () => setSearchOpen(true),
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-paper dark:bg-brand-ink text-brand-navy dark:text-[#F4EFE4]">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-brand-gold focus:text-brand-navy focus:font-bold focus:shadow-lg"
      >
        Ir para o conteúdo principal
      </a>

      <Navbar onOpenSearch={() => setSearchOpen(true)} />

      {offlineBanner && (
        <div className="bg-brand-goldSoft dark:bg-brand-slate border-b border-brand-gold/40 px-4 py-2 text-center text-xs font-medium text-brand-navy dark:text-brand-goldBright">
          Visualização com catálogo local: conecte o servidor PHP + MySQL para downloads reais e painel administrativo.
        </div>
      )}

      <main id="conteudo-principal" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet context={ctx} />
      </main>

      <Footer />
      <MobileBottomNav onOpenSearch={() => setSearchOpen(true)} />
      <VLibrasWidget />

      {botEnabled && botReadyToMount && (
        <Suspense fallback={null}>
          <AssistenteWidget onPreviewPdf={(item) => setPreviewPdf(item)} />
        </Suspense>
      )}

      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onPreviewPdf={(item) => setPreviewPdf(item)}
      />

      <PdfPreviewModal attachment={previewPdf} onClose={() => setPreviewPdf(null)} />
    </div>
  );
};
