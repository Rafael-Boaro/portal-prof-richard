import type { BookPurchaseLink, PostItem } from '../types/portal';

export type StoreVisualKind =
  | 'amazon'
  | 'mercadolivre'
  | 'clubedeautores'
  | 'estantevirtual'
  | 'ebook'
  | 'generic';

export interface NormalizedPurchaseLink {
  store: string;
  label: string;
  url: string;
  kind: StoreVisualKind;
  isPrimary: boolean;
}

export function isValidHttpsUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!/^https:\/\/\S+/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function detectStoreKind(store: string, url: string): StoreVisualKind {
  const s = `${store} ${url}`.toLowerCase();
  if (s.includes('amazon.') || s.includes('amzn.')) return 'amazon';
  if (s.includes('mercadolivre') || s.includes('mercadolibre')) return 'mercadolivre';
  if (s.includes('clubedeautores') || s.includes('clube de autores')) return 'clubedeautores';
  if (s.includes('estantevirtual') || s.includes('estante virtual')) return 'estantevirtual';
  if (s.includes('hotmart') || s.includes('kiwify') || s.includes('kindle')) return 'ebook';
  return 'generic';
}

/**
 * Retorna a tag principal real cadastrada no banco para o livro (sem dedução por título).
 */
export function getBookPrimaryTag(book: PostItem): string | null {
  if (book.tags && book.tags.length > 0) {
    return book.tags[0].nome;
  }
  return null;
}

/**
 * Retorna apenas os links diretos HTTPS válidos vindos do banco (`posts.links_compra`).
 * Destaca a Amazon como loja primária caso esteja presente; caso contrário, a 1ª loja da ordem definida no admin.
 */
export function getBookPurchaseLinks(book: PostItem): NormalizedPurchaseLink[] {
  const rawList: BookPurchaseLink[] = Array.isArray(book.links_compra) ? book.links_compra : [];

  const valid = rawList
    .filter((item) => item && item.store?.trim() && isValidHttpsUrl(item.url))
    .map((item) => {
      const store = item.store.trim();
      const url = item.url.trim();
      const kind = detectStoreKind(store, url);
      const rawLabel = (item.label ?? item.subtitle ?? '').trim();
      const defaultLabel =
        kind === 'amazon' ? 'Comprar na Amazon' : `Comprar em ${store}`;
      return {
        store,
        label: rawLabel || defaultLabel,
        url,
        kind,
        isPrimary: false,
      };
    });

  if (valid.length === 0) {
    return [];
  }

  const amazonIdx = valid.findIndex((item) => item.kind === 'amazon');
  const primaryIdx = amazonIdx >= 0 ? amazonIdx : 0;

  // Se a Amazon estiver na lista mas não na 1ª posição, mantemos o destaque visual nela
  return valid.map((item, idx) => ({
    ...item,
    isPrimary: idx === primaryIdx,
  }));
}

export function getPrimaryPurchaseLink(book: PostItem): NormalizedPurchaseLink | null {
  const links = getBookPurchaseLinks(book);
  if (links.length === 0) return null;
  return links.find((l) => l.isPrimary) ?? links[0];
}

/**
 * Retorna o URL de vídeo de apresentação vindo do banco (`video_url`).
 */
export function getBookVideoUrl(book: PostItem): string | null {
  if (book.video_url && /^https?:\/\/\S+/i.test(book.video_url.trim())) {
    return book.video_url.trim();
  }
  return null;
}

export function extractYoutubeId(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id && /^[\w-]{6,20}$/.test(id) ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[\w-]{6,20}$/.test(v)) return v;
      const shortsMatch = parsed.pathname.match(/\/(?:embed|shorts)\/([\w-]{6,20})/);
      if (shortsMatch) return shortsMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * URL de busca claramente identificada como pesquisa quando o livro ainda não possui link direto no banco.
 */
export function buildExplicitStoreSearchUrl(titulo: string): string {
  const q = encodeURIComponent(`${titulo} Richard`);
  return `https://www.amazon.com.br/s?k=${q}`;
}

export function getBookCanonicalPath(slug: string): string {
  return `/livros/${encodeURIComponent(slug)}`;
}

export function getBookShareUrl(slug: string): string {
  const path = getBookCanonicalPath(slug);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function getBookWhatsAppShareUrl(book: PostItem): string {
  const url = getBookShareUrl(book.slug);
  const text = `Confira o livro "${book.titulo}", do Prof. Me. Richard: ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
