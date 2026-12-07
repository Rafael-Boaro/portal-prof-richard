import type { PostItem } from '../types/portal';

interface SeoPayload {
  title: string;
  description: string;
  canonicalPath?: string | null;
  robots?: string;
  ogType?: 'website' | 'book';
  ogImage?: string | null;
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyClientSeo(payload: SeoPayload): void {
  if (typeof document === 'undefined') return;

  const origin = window.location.origin;
  document.title = payload.title;

  upsertMeta('name', 'description', payload.description);
  upsertMeta('name', 'robots', payload.robots || 'index, follow');

  let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (payload.canonicalPath) {
    const fullUrl = payload.canonicalPath.startsWith('http')
      ? payload.canonicalPath
      : `${origin}${payload.canonicalPath}`;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', fullUrl);
    upsertMeta('property', 'og:url', fullUrl);
  } else if (canonicalEl) {
    canonicalEl.remove();
  }

  upsertMeta('property', 'og:type', payload.ogType || 'website');
  upsertMeta('property', 'og:title', payload.title);
  upsertMeta('property', 'og:description', payload.description);
  upsertMeta('name', 'twitter:title', payload.title);
  upsertMeta('name', 'twitter:description', payload.description);

  if (payload.ogImage) {
    const fullImg = payload.ogImage.startsWith('http')
      ? payload.ogImage
      : `${origin}${encodeURI(payload.ogImage)}`;
    upsertMeta('property', 'og:image', fullImg);
    upsertMeta('name', 'twitter:image', fullImg);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
  }

  let scriptEl = document.getElementById('portal-jsonld') as HTMLScriptElement | null;
  if (payload.jsonLd) {
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'portal-jsonld';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(payload.jsonLd);
  } else if (scriptEl) {
    scriptEl.remove();
  }
}

export function buildBookClientSeo(book: PostItem): SeoPayload {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const canonicalPath = `/livros/${encodeURIComponent(book.slug)}`;
  const title = book.seo_title || `${book.titulo} — Livro Prof. Me. Richard`;
  const desc = (
    book.seo_description ||
    book.descricao ||
    'Obra didática autoral do Prof. Me. Richard em Matemática, Física e Educação.'
  ).slice(0, 160);
  const imgUrl = book.imagem_url
    ? `${origin}${encodeURI(book.imagem_url)}`
    : `${origin}/assets/images/og-default.jpg`;

  const bookSchema: Record<string, unknown> = {
    '@type': 'Book',
    name: book.titulo,
    description: desc,
    image: imgUrl,
    url: `${origin}${canonicalPath}`,
    inLanguage: 'pt-BR',
    author: {
      '@type': 'Person',
      name: 'Prof. Me. Richard',
      url: `${origin}/sobre`,
    },
  };
  if (book.isbn) bookSchema.isbn = book.isbn;
  if (book.editora) bookSchema.publisher = { '@type': 'Organization', name: book.editora };
  if (book.data_publicacao) bookSchema.datePublished = book.data_publicacao;
  if (book.num_paginas) bookSchema.numberOfPages = book.num_paginas;

  const links = (book.links_compra || []).filter((l) => Boolean(l.url));
  if (links.length > 0) {
    bookSchema.workExample = links.map((l) => ({
      '@type': 'Book',
      name: book.titulo,
      url: l.url,
      ...(book.preco && book.preco > 0
        ? {
            offers: {
              '@type': 'Offer',
              url: l.url,
              price: Number(book.preco).toFixed(2),
              priceCurrency: book.moeda || 'BRL',
              availability: 'https://schema.org/InStock',
            },
          }
        : {}),
    }));
  }

  return {
    title,
    description: desc,
    canonicalPath,
    ogType: 'book',
    ogImage: book.imagem_url || '/assets/images/og-default.jpg',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          name: 'Portal Prof. Richard',
          url: `${origin}/`,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Início', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Livros', item: `${origin}/livros` },
            { '@type': 'ListItem', position: 3, name: book.titulo, item: `${origin}${canonicalPath}` },
          ],
        },
        bookSchema,
      ],
    },
  };
}
