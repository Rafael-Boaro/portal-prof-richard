import React, { useEffect } from 'react';

declare global {
  interface Window {
    VLibras?: {
      Widget: new (url: string) => void;
    };
    __vlibrasLoaded?: boolean;
  }
}

export const VLibrasWidget: React.FC = () => {
  useEffect(() => {
    if (window.__vlibrasLoaded) return;
    window.__vlibrasLoaded = true;

    const existing = document.querySelector('script[src*="vlibras-plugin.js"]');
    if (existing) return;

    const script = document.createElement('script');
    script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    script.async = true;
    script.onload = () => {
      try {
        if (window.VLibras?.Widget) {
          new window.VLibras.Widget('https://vlibras.gov.br/app');
        }
      } catch {
        // VLibras opcional em ambiente offline
      }
    };
    document.body.appendChild(script);
  }, []);

  return (
    <div {...({ vw: 'true' } as React.HTMLAttributes<HTMLDivElement>)} className="enabled">
      <div {...({ 'vw-access-button': 'true' } as React.HTMLAttributes<HTMLDivElement>)} className="active" />
      <div {...({ 'vw-plugin-wrapper': 'true' } as React.HTMLAttributes<HTMLDivElement>)}>
        <div className="vw-plugin-top-wrapper" />
      </div>
    </div>
  );
};
