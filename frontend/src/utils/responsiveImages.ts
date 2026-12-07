export interface ResponsiveImageAttrs {
  src: string;
  webpSrcSet?: string;
  sizes?: string;
  width: number;
  height: number;
}

export const OPTIMIZED_IMAGE_MANIFEST: Record<
  string,
  { w400?: string; w800?: string; width: number; height: number }
> = {
  '/assets/images/logo.png': {
    width: 256,
    height: 144,
    w400: '/assets/images/_opt/logo-23eba3-128w.webp',
    w800: '/assets/images/_opt/logo-23eba3-256w.webp',
  },
  '/assets/images/professor.jpeg': {
    width: 1280,
    height: 576,
    w400: '/assets/images/_opt/professor-bf28a7-400w.webp',
    w800: '/assets/images/_opt/professor-bf28a7-800w.webp',
  },
  '/assets/images/livros/A Física da Prova Paulista nas 3 Séries do Ensino Médio (A Matemática e a Física do Ensino Médio na Prova Paulista).jpg': {
    width: 295,
    height: 425,
    w400: '/assets/images/_opt/a-fisica-da-prova-paulista-c67a1a-400w.webp',
    w800: '/assets/images/_opt/a-fisica-da-prova-paulista-c67a1a-800w.webp',
  },
  '/assets/images/livros/A Matemática da Prova Paulista na 1ª série do Ensino Médio.jpg': {
    width: 309,
    height: 445,
    w400: '/assets/images/_opt/a-matematica-da-prova-paul-2056be-400w.webp',
    w800: '/assets/images/_opt/a-matematica-da-prova-paul-2056be-800w.webp',
  },
  '/assets/images/livros/A Matemática do Ensino Médio com uso do Software MAXIMA.jpg': {
    width: 293,
    height: 466,
    w400: '/assets/images/_opt/a-matematica-do-ensino-med-619a0c-400w.webp',
    w800: '/assets/images/_opt/a-matematica-do-ensino-med-619a0c-800w.webp',
  },
  '/assets/images/livros/A Matemática do Ensino Médio na Prova Paulista.jpg': {
    width: 671,
    height: 1000,
    w400: '/assets/images/_opt/a-matematica-do-ensino-med-1f46e1-400w.webp',
    w800: '/assets/images/_opt/a-matematica-do-ensino-med-1f46e1-800w.webp',
  },
  '/assets/images/livros/A matemática da Prova Paulista na 2ª série do Ensino Médio.jpg': {
    width: 295,
    height: 425,
    w400: '/assets/images/_opt/a-matematica-da-prova-paul-72339c-400w.webp',
    w800: '/assets/images/_opt/a-matematica-da-prova-paul-72339c-800w.webp',
  },
  '/assets/images/livros/A matemática da Prova Paulista na 3ª série do Ensino Médio.jpg': {
    width: 295,
    height: 425,
    w400: '/assets/images/_opt/a-matematica-da-prova-paul-c56c00-400w.webp',
    w800: '/assets/images/_opt/a-matematica-da-prova-paul-c56c00-800w.webp',
  },
  '/assets/images/livros/Cálculo com Geometria Analítica no software MAXIMA (Coleção Matemática com o Software MAXIMA.jpg': {
    width: 293,
    height: 466,
    w400: '/assets/images/_opt/calculo-com-geometria-anal-ca17ea-400w.webp',
    w800: '/assets/images/_opt/calculo-com-geometria-anal-ca17ea-800w.webp',
  },
  '/assets/images/livros/Cálculo para iniciantes: derivadas e integrais de funções com uma variável real.png': {
    width: 667,
    height: 1000,
    w400: '/assets/images/_opt/calculo-para-iniciantes-de-7a91a9-400w.webp',
    w800: '/assets/images/_opt/calculo-para-iniciantes-de-7a91a9-800w.webp',
  },
  '/assets/images/livros/Do papel ao Pix: transformações do dinheiro na economia brasileira.jpg': {
    width: 1024,
    height: 1536,
    w400: '/assets/images/_opt/do-papel-ao-pix-transforma-2a120b-400w.webp',
    w800: '/assets/images/_opt/do-papel-ao-pix-transforma-2a120b-800w.webp',
  },
  '/assets/images/livros/Geometria Analítica para Iniciantes: vetores e suas aplicações.jpg': {
    width: 843,
    height: 1264,
    w400: '/assets/images/_opt/geometria-analitica-para-i-c8fce1-400w.webp',
    w800: '/assets/images/_opt/geometria-analitica-para-i-c8fce1-800w.webp',
  },
  '/assets/images/livros/Matemágicas: uma aprendizagem matemática encantadora e divertida.jpg': {
    width: 667,
    height: 1000,
    w400: '/assets/images/_opt/matemagicas-uma-aprendizag-630929-400w.webp',
    w800: '/assets/images/_opt/matemagicas-uma-aprendizag-630929-800w.webp',
  },
  '/assets/images/fisicos/einstein.jpg': {
    width: 818,
    height: 1000,
    w400: '/assets/images/_opt/einstein-1650e1-400w.webp',
    w800: '/assets/images/_opt/einstein-1650e1-800w.webp',
  },
  '/assets/images/fisicos/galileu.jpg': {
    width: 787,
    height: 1000,
    w400: '/assets/images/_opt/galileu-eec825-400w.webp',
    w800: '/assets/images/_opt/galileu-eec825-800w.webp',
  },
  '/assets/images/fisicos/hawking.jpg': {
    width: 250,
    height: 359,
    w400: '/assets/images/_opt/hawking-6d3032-400w.webp',
    w800: '/assets/images/_opt/hawking-6d3032-800w.webp',
  },
  '/assets/images/fisicos/newton.png': {
    width: 1000,
    height: 619,
    w400: '/assets/images/_opt/newton-9005b5-400w.webp',
    w800: '/assets/images/_opt/newton-9005b5-800w.webp',
  },
};

export function getResponsiveImageProps(
  rawSrc: string,
  sizes = '(max-width: 640px) 70vw, 320px',
  defaultWidth = 600,
  defaultHeight = 800
): ResponsiveImageAttrs {
  const entry = OPTIMIZED_IMAGE_MANIFEST[rawSrc];
  if (!entry) {
    return {
      src: rawSrc,
      width: defaultWidth,
      height: defaultHeight,
    };
  }

  const parts: string[] = [];
  if (entry.w400) {
    const w1 = rawSrc.endsWith('logo.png') ? '128w' : '400w';
    parts.push(`${entry.w400} ${w1}`);
  }
  if (entry.w800) {
    const w2 = rawSrc.endsWith('logo.png') ? '256w' : '800w';
    parts.push(`${entry.w800} ${w2}`);
  }

  return {
    src: rawSrc,
    webpSrcSet: parts.length > 0 ? parts.join(', ') : undefined,
    sizes: parts.length > 0 ? sizes : undefined,
    width: entry.width,
    height: entry.height,
  };
}
