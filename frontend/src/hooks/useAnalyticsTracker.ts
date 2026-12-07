import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ADMIN_SLUG, portalApi } from '../services/api';

let sentInitialReferrer = false;

/**
 * Envia visualizações de página de forma anônima (sem cookies) a cada troca de rota pública.
 * Nunca bloqueia a navegação, ignora rotas administrativas e envia document.referrer
 * apenas na primeira página da sessão.
 */
export function useAnalyticsTracker(): void {
  const { pathname } = useLocation();
  const lastSentPathRef = useRef<string>('');

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if ((document as Document & { prerendering?: boolean }).prerendering) return;
    if (document.visibilityState === 'prerender' as DocumentVisibilityState) return;

    const cleanPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    if (cleanPath === `/${ADMIN_SLUG}` || cleanPath.startsWith(`/${ADMIN_SLUG}/`)) {
      return;
    }
    if (lastSentPathRef.current === cleanPath) {
      return;
    }
    lastSentPathRef.current = cleanPath;

    let referrer: string | undefined;
    if (!sentInitialReferrer) {
      sentInitialReferrer = true;
      if (document.referrer) {
        referrer = document.referrer;
      }
    }

    portalApi.trackPageView(cleanPath, referrer);
  }, [pathname]);
}
