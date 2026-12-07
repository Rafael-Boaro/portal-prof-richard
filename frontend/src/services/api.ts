import type {
  AdminUser,
  AttachmentItem,
  AuditLogItem,
  BookNeighbor,
  BotAdminConfig,
  BotAdminMetrics,
  BotConfigPublic,
  BotFaqAdminItem,
  BotReply,
  BotUnansweredGroup,
  CategoryItem,
  ClickReportSummary,
  ContactMessageItem,
  DashboardAnalyticsReport,
  PaginatedResult,
  PortalStats,
  PostItem,
  SerieGroup,
  SerieSummary,
  TagItem,
  TagMetaItem,
} from '../types/portal';

export const ADMIN_SLUG = typeof __ADMIN_PATH__ !== 'undefined' && __ADMIN_PATH__ ? __ADMIN_PATH__ : 'biblioteca';

let csrfTokenCache = '';
let offlineMode = false;
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function isOfflineDemoMode(): boolean {
  return offlineMode;
}

export function setCsrfToken(token: string): void {
  if (token) {
    csrfTokenCache = token;
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;
  code?: string;

  constructor(message: string, status: number, errors?: Record<string, string>, code?: string) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

const EMPTY_STATS: PortalStats = {
  livros: 0,
  publicacoes: 0,
  pdfs: 0,
  downloads: 0,
};

async function ensureCsrfToken(): Promise<string> {
  if (csrfTokenCache) return csrfTokenCache;
  try {
    const res = await fetch('/api/public/bootstrap', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      if (data?.csrfToken) {
        csrfTokenCache = data.csrfToken;
        return csrfTokenCache;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

async function requestJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    body?: Record<string, unknown> | FormData | null;
    fallback?: () => T;
    _retriedCsrf?: boolean;
  } = {}
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  let fetchBody: BodyInit | undefined;
  if (method === 'POST') {
    const token = await ensureCsrfToken();
    if (token) {
      headers['X-CSRF-TOKEN'] = token;
    }
    if (options.body instanceof FormData) {
      if (token) {
        options.body.set('_csrf_token', token);
      }
      fetchBody = options.body;
    } else if (options.body) {
      headers['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify({ ...options.body, _csrf_token: token });
    } else {
      headers['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify({ _csrf_token: token });
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      credentials: 'same-origin',
      body: fetchBody,
    });
  } catch {
    if (options.fallback) {
      offlineMode = true;
      return options.fallback();
    }
    throw new ApiError('Servidor PHP inacessível no momento.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (options.fallback) {
      offlineMode = true;
      return options.fallback();
    }
    throw new ApiError('Resposta inválida do servidor PHP (verifique se o backend PHP está rodando).', response.status || 502);
  }

  const data = await response.json();

  if (data?.csrfToken) {
    csrfTokenCache = data.csrfToken;
  }

  if (response.status === 419 && method === 'POST' && !options._retriedCsrf) {
    csrfTokenCache = '';
    const refreshed = await ensureCsrfToken();
    if (refreshed) {
      return requestJson<T>(url, { ...options, _retriedCsrf: true });
    }
  }

  if (
    response.status === 401 &&
    url.startsWith(`/api/${ADMIN_SLUG}/`) &&
    !url.endsWith('/login') &&
    !url.endsWith('/session')
  ) {
    unauthorizedHandler?.();
  }

  if (!response.ok || data?.ok === false) {
    if (response.status >= 500 && options.fallback) {
      offlineMode = true;
      return options.fallback();
    }
    throw new ApiError(
      data?.error || `Erro na requisição (${response.status}).`,
      response.status,
      data?.errors,
      data?.code
    );
  }

  offlineMode = false;
  return data as T;
}

export const portalApi = {
  async bootstrap() {
    return requestJson<{
      ok: boolean;
      csrfToken: string;
      site: { nome: string; descricao: string; email: string };
      stats: PortalStats;
      assistente?: { ativo: boolean; nome: string };
    }>('/api/public/bootstrap', {
      fallback: () => ({
        ok: true,
        csrfToken: '',
        site: {
          nome: 'Portal Prof. Richard',
          descricao: 'Livros autorais e material gratuito para o Ensino Médio — Matemática e Física',
          email: 'didaticamaxima@gmail.com',
        },
        stats: EMPTY_STATS,
        assistente: { ativo: false, nome: '' },
      }),
    });
  },

  async home() {
    return requestJson<{
      ok: boolean;
      livros: PostItem[];
      livros_destaque: PostItem[];
      cursos: PostItem[];
      curiosidades: PostItem[];
      destaque: PostItem[];
      series_summary: SerieSummary[];
      stats: PortalStats;
    }>('/api/public/home', {
      fallback: () => ({
        ok: true,
        livros: [],
        livros_destaque: [],
        cursos: [],
        curiosidades: [],
        destaque: [],
        series_summary: [],
        stats: EMPTY_STATS,
      }),
    });
  },

  async ensinoMedio(serie: number) {
    return requestJson<{
      ok: boolean;
      serie: number;
      disciplinas: SerieGroup[];
      series_summary: SerieSummary[];
      livros_recomendados: PostItem[];
    }>(`/api/public/ensino-medio?serie=${serie}`, {
      fallback: () => ({
        ok: true,
        serie,
        disciplinas: [],
        series_summary: [],
        livros_recomendados: [],
      }),
    });
  },

  async livros() {
    return requestJson<{ ok: boolean; livros: PostItem[]; tags: TagItem[] }>('/api/public/livros', {
      fallback: () => ({ ok: true, livros: [], tags: [] }),
    });
  },

  async livroBySlug(slug: string) {
    return requestJson<{
      ok: boolean;
      livro: PostItem;
      anterior: BookNeighbor | null;
      proximo: BookNeighbor | null;
      relacionados: PostItem[];
    }>(`/api/public/livros/${encodeURIComponent(slug)}`);
  },

  async livrosPorTema(tagSlug: string) {
    return requestJson<{
      ok: boolean;
      tag: TagMetaItem;
      livros: PostItem[];
      outros_temas: TagMetaItem[];
    }>(`/api/public/livros/tema/${encodeURIComponent(tagSlug)}`);
  },

  async materialBySlug(slug: string) {
    return requestJson<{
      ok: boolean;
      material: AttachmentItem;
      relacionados: AttachmentItem[];
      livros_recomendados: PostItem[];
    }>(`/api/public/materiais/${encodeURIComponent(slug)}`);
  },

  async curiosidades() {
    return requestJson<{ ok: boolean; curiosidades: PostItem[] }>('/api/public/curiosidades', {
      fallback: () => ({ ok: true, curiosidades: [] }),
    });
  },

  async busca(q: string) {
    const clean = q.trim();
    return requestJson<{
      ok: boolean;
      q: string;
      posts: PostItem[];
      anexos: AttachmentItem[];
      livros_recomendados: PostItem[];
      total: number;
    }>(`/api/public/busca?q=${encodeURIComponent(clean)}`, {
      fallback: () => ({
        ok: true,
        q: clean,
        posts: [],
        anexos: [],
        livros_recomendados: [],
        total: 0,
      }),
    });
  },

  async sendContato(payload: {
    nome: string;
    email: string;
    tipo: string;
    assunto: string;
    mensagem: string;
  }) {
    return requestJson<{ ok: boolean; message: string }>('/api/public/contato', {
      method: 'POST',
      body: payload,
    });
  },

  /**
   * Envia evento leve sem bloquear navegação (sendBeacon com fallback fetch keepalive).
   */
  _sendBeaconJson(endpoint: string, data: Record<string, unknown>): void {
    const webdriver = typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver);
    if (webdriver) return;

    const payload = JSON.stringify({ ...data, webdriver: false });
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon(endpoint, blob)) {
          return;
        }
      }
      void fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: payload,
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {});
    } catch {
      // Nunca interrompe a navegação do visitante
    }
  },

  trackPageView(path: string, referrer?: string): void {
    this._sendBeaconJson('/api/public/visita', {
      path,
      ...(referrer ? { referrer } : {}),
    });
  },

  trackBookOpen(postId: number, origem = 'vitrine'): void {
    this._sendBeaconJson('/api/public/eventos-livro', {
      post_id: postId,
      tipo: 'abrir',
      origem,
    });
  },

  trackPurchaseClick(postId: number, loja: string, origem = 'vitrine'): void {
    this._sendBeaconJson('/api/public/cliques-compra', {
      post_id: postId,
      loja,
      origem,
    });
  },

  async assistenteConfig() {
    return requestJson<{ ok: boolean } & BotConfigPublic>('/api/public/assistente/config');
  },

  async assistenteEnviar(mensagem: string, estado?: Record<string, unknown> | null) {
    return requestJson<{ ok: boolean; resposta: BotReply }>('/api/public/assistente', {
      method: 'POST',
      body: { mensagem, estado: estado ?? null },
    });
  },
};

const apiAdm = `/api/${ADMIN_SLUG}`;

export const adminApi = {
  async session() {
    return requestJson<{
      ok: boolean;
      authenticated: boolean;
      admin: AdminUser | null;
      csrfToken: string;
      bot_feature_enabled?: boolean;
    }>(`${apiAdm}/session`);
  },

  async login(email: string, password: string, remember: boolean) {
    return requestJson<{
      ok: boolean;
      admin: AdminUser;
      csrfToken: string;
    }>(`${apiAdm}/login`, {
      method: 'POST',
      body: { email, password, remember },
    });
  },

  async logout() {
    return requestJson<{ ok: boolean; csrfToken: string }>(`${apiAdm}/logout`, {
      method: 'POST',
    });
  },

  async dashboard(dias = 30, refresh = false) {
    const qs = new URLSearchParams({ dias: String(dias) });
    if (refresh) qs.set('refresh', '1');
    return requestJson<{
      ok: boolean;
      stats: {
        posts_publicados: number;
        posts_rascunhos: number;
        posts_total: number;
        anexos_total: number;
        downloads_total: number;
        mensagens_nao_lidas: number;
        cliques_compra_30d?: number;
      };
      cliquesCompra?: ClickReportSummary;
      analytics?: DashboardAnalyticsReport | null;
      recentLogs: AuditLogItem[];
    }>(`${apiAdm}/dashboard?${qs.toString()}`);
  },

  dashboardCsvUrl(dias = 30): string {
    return `${apiAdm}/dashboard/exportar-csv?dias=${encodeURIComponent(String(dias))}`;
  },

  async posts(params: { pagina?: number; status?: string; categoria?: number; q?: string }) {
    const qs = new URLSearchParams();
    if (params.pagina) qs.set('pagina', String(params.pagina));
    if (params.status) qs.set('status', params.status);
    if (params.categoria) qs.set('categoria', String(params.categoria));
    if (params.q) qs.set('q', params.q);
    return requestJson<{
      ok: boolean;
      pagination: PaginatedResult<PostItem>;
      categorias: CategoryItem[];
    }>(`${apiAdm}/posts?${qs.toString()}`);
  },

  async getPost(id: number) {
    return requestJson<{
      ok: boolean;
      post: PostItem;
      categorias: CategoryItem[];
    }>(`${apiAdm}/posts/${id}`);
  },

  async createPost(formData: FormData) {
    return requestJson<{ ok: boolean; message: string; post: PostItem }>(`${apiAdm}/posts`, {
      method: 'POST',
      body: formData,
    });
  },

  async updatePost(id: number, formData: FormData) {
    return requestJson<{ ok: boolean; message: string; post: PostItem }>(`${apiAdm}/posts/${id}/atualizar`, {
      method: 'POST',
      body: formData,
    });
  },

  async deletePost(id: number) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/posts/${id}/excluir`, {
      method: 'POST',
    });
  },

  async categorias() {
    return requestJson<{ ok: boolean; categorias: CategoryItem[] }>(`${apiAdm}/categorias`);
  },

  async createCategoria(payload: { nome: string; tipo: string; serie: number | null; ordem: number }) {
    return requestJson<{ ok: boolean; message: string; categoria: CategoryItem }>(`${apiAdm}/categorias`, {
      method: 'POST',
      body: payload,
    });
  },

  async updateCategoria(id: number, payload: { nome: string; tipo: string; serie: number | null; ordem: number }) {
    return requestJson<{ ok: boolean; message: string; categoria: CategoryItem }>(
      `${apiAdm}/categorias/${id}/atualizar`,
      { method: 'POST', body: payload }
    );
  },

  async deleteCategoria(id: number) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/categorias/${id}/excluir`, {
      method: 'POST',
    });
  },

  async anexos(params: { pagina?: number; tipo?: string; serie?: number; q?: string }) {
    const qs = new URLSearchParams();
    if (params.pagina) qs.set('pagina', String(params.pagina));
    if (params.tipo) qs.set('tipo', params.tipo);
    if (params.serie) qs.set('serie', String(params.serie));
    if (params.q) qs.set('q', params.q);
    return requestJson<{
      ok: boolean;
      pagination: PaginatedResult<AttachmentItem>;
      disciplinas: CategoryItem[];
    }>(`${apiAdm}/anexos?${qs.toString()}`);
  },

  async createAnexo(formData: FormData) {
    return requestJson<{ ok: boolean; message: string; anexo: AttachmentItem }>(`${apiAdm}/anexos`, {
      method: 'POST',
      body: formData,
    });
  },

  async updateAnexo(id: number, formData: FormData) {
    return requestJson<{ ok: boolean; message: string; anexo: AttachmentItem }>(`${apiAdm}/anexos/${id}/atualizar`, {
      method: 'POST',
      body: formData,
    });
  },

  async deleteAnexo(id: number) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/anexos/${id}/excluir`, {
      method: 'POST',
    });
  },

  async admins() {
    return requestJson<{ ok: boolean; admins: AdminUser[]; currentId: number }>(`${apiAdm}/admins`);
  },

  async createAdmin(payload: { nome: string; email: string; senha: string; senha_confirm: string }) {
    return requestJson<{ ok: boolean; message: string; admin: AdminUser }>(`${apiAdm}/admins`, {
      method: 'POST',
      body: payload,
    });
  },

  async toggleAdminActive(id: number) {
    return requestJson<{ ok: boolean; ativo: boolean; message: string }>(`${apiAdm}/admins/${id}/toggle-ativo`, {
      method: 'POST',
    });
  },

  async changeAdminPassword(id: number, payload: { nova_senha: string; confirma_senha: string }) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/admins/${id}/senha`, {
      method: 'POST',
      body: payload,
    });
  },

  async mensagens(pagina = 1) {
    return requestJson<{
      ok: boolean;
      pagination: PaginatedResult<ContactMessageItem>;
      unread: number;
    }>(`${apiAdm}/mensagens?pagina=${pagina}`);
  },

  async toggleMensagemRead(id: number, lida: boolean) {
    return requestJson<{ ok: boolean; lida: boolean }>(`${apiAdm}/mensagens/${id}/lida`, {
      method: 'POST',
      body: { lida },
    });
  },

  async deleteMensagem(id: number) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/mensagens/${id}/excluir`, {
      method: 'POST',
    });
  },

  async configuracoes() {
    return requestJson<{
      ok: boolean;
      settings: {
        site_nome: string;
        site_descricao: string;
        contato_email: string;
        seo_gsc_verification: string;
        seo_bing_verification: string;
        seo_analytics_id: string;
      };
      temas: TagMetaItem[];
    }>(`${apiAdm}/configuracoes`);
  },

  async updateConfiguracoes(payload: {
    site_nome: string;
    site_descricao: string;
    contato_email: string;
    seo_gsc_verification: string;
    seo_bing_verification: string;
    seo_analytics_id: string;
  }) {
    return requestJson<{ ok: boolean; message: string }>(`${apiAdm}/configuracoes`, {
      method: 'POST',
      body: payload,
    });
  },

  async updateTemaSeo(
    id: number,
    payload: { descricao: string; seo_title: string; seo_description: string }
  ) {
    return requestJson<{ ok: boolean; message: string; temas: TagMetaItem[] }>(
      `${apiAdm}/configuracoes/temas/${id}`,
      { method: 'POST', body: payload }
    );
  },

  async assistente(dias = 30) {
    return requestJson<{
      ok: boolean;
      config: BotAdminConfig;
      faqs: BotFaqAdminItem[];
      sem_resposta: BotUnansweredGroup[];
      metricas: BotAdminMetrics;
    }>(`${apiAdm}/assistente?dias=${dias}`);
  },

  async updateAssistenteConfig(payload: {
    ativo: boolean;
    nome: string;
    saudacao: string;
    limiar: number;
  }) {
    return requestJson<{ ok: boolean; message: string; config: BotAdminConfig }>(
      `${apiAdm}/assistente/config`,
      { method: 'POST', body: payload }
    );
  },

  async createAssistenteFaq(payload: {
    pergunta: string;
    resposta: string;
    palavras_chave: string;
    sinonimos: string;
    link_label: string;
    link_url: string;
    ativo: boolean;
    ordem: number;
  }) {
    return requestJson<{ ok: boolean; message: string; faq: BotFaqAdminItem }>(
      `${apiAdm}/assistente/faqs`,
      { method: 'POST', body: payload }
    );
  },

  async updateAssistenteFaq(
    id: number,
    payload: {
      pergunta: string;
      resposta: string;
      palavras_chave: string;
      sinonimos: string;
      link_label: string;
      link_url: string;
      ativo: boolean;
      ordem: number;
    }
  ) {
    return requestJson<{ ok: boolean; message: string; faq: BotFaqAdminItem }>(
      `${apiAdm}/assistente/faqs/${id}/atualizar`,
      { method: 'POST', body: payload }
    );
  },

  async deleteAssistenteFaq(id: number) {
    return requestJson<{ ok: boolean; message: string }>(
      `${apiAdm}/assistente/faqs/${id}/excluir`,
      { method: 'POST' }
    );
  },

  async testarAssistente(mensagem: string) {
    return requestJson<{
      ok: boolean;
      tempo_ms: number;
      resultado: BotReply & { respondida?: boolean };
    }>(`${apiAdm}/assistente/testar`, {
      method: 'POST',
      body: { mensagem },
    });
  },
};
