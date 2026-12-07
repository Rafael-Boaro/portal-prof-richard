export interface TagItem {
  id: number;
  nome: string;
  slug: string;
}

export interface TagMetaItem extends TagItem {
  descricao?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  livros_count?: number;
  last_updated?: string | null;
}

export interface BookPurchaseLink {
  store: string;
  label?: string;
  subtitle?: string;
  url: string;
}

export interface BookNeighbor {
  id: number;
  titulo: string;
  slug: string;
  imagem_url: string | null;
}

export interface PostItem {
  id: number;
  category_id: number;
  titulo: string;
  subtitulo?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  slug: string;
  descricao: string | null;
  conteudo: string | null;
  link_externo: string | null;
  video_url?: string | null;
  links_compra?: BookPurchaseLink[];
  formato?: string | null;
  isbn?: string | null;
  editora?: string | null;
  data_publicacao?: string | null;
  num_paginas?: number | null;
  preco?: number | null;
  moeda?: string | null;
  imagem: string | null;
  imagem_alt?: string | null;
  imagem_url: string | null;
  destaque: boolean;
  status: 'publicado' | 'rascunho' | 'agendado';
  publicar_em?: string | null;
  ordem: number;
  created_at?: string;
  updated_at?: string;
  categoria_nome?: string;
  categoria_slug?: string;
  tags?: TagItem[];
}

export interface AttachmentItem {
  id: number;
  category_id: number;
  categoria_nome?: string;
  categoria_slug?: string;
  categoria_serie?: number | null;
  nome: string;
  slug: string;
  descricao: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  tipo: 'lista' | 'teorico' | 'outro';
  filename?: string;
  tamanho: number | null;
  downloads: number;
  ordem: number;
  download_url: string;
  preview_url: string;
  page_url?: string;
  created_at?: string;
}

export interface SerieGroup {
  category_id: number;
  category_name: string;
  category_slug: string;
  lista: AttachmentItem[];
  teorico: AttachmentItem[];
  outro: AttachmentItem[];
}

export interface SerieSummary {
  serie: number;
  total: number;
  listas: number;
  teoricos: number;
  downloads: number;
}

export interface CategoryItem {
  id: number;
  nome: string;
  slug: string;
  tipo: 'disciplina' | 'colecao';
  serie: number | null;
  ordem: number;
  posts_count?: number;
  attachments_count?: number;
}

export interface PortalStats {
  livros: number;
  publicacoes: number;
  pdfs: number;
  downloads: number;
}

export interface AdminUser {
  id: number;
  nome: string;
  email: string;
  ativo?: number | boolean;
  created_at?: string;
}

export interface AuditLogItem {
  id: number;
  admin_id: number | null;
  admin_nome: string | null;
  admin_email: string | null;
  action: string;
  target_type: string | null;
  target_id: number | null;
  details: string | null;
  ip: string;
  created_at: string;
}

export interface ContactMessageItem {
  id: number;
  nome: string;
  email: string;
  tipo: 'aluno' | 'professor' | 'responsavel' | 'visitante';
  assunto: string;
  mensagem: string;
  ip: string;
  lida: boolean;
  created_at: string;
}

export interface ClickByBookStat {
  post_id: number;
  titulo: string;
  slug: string;
  imagem_url: string | null;
  cliques: number;
}

export interface ClickByStoreStat {
  loja: string;
  cliques: number;
}

export interface ClickReportSummary {
  dias: number;
  total_periodo: number;
  total_geral: number;
  por_livro: ClickByBookStat[];
  por_loja: ClickByStoreStat[];
}

export interface AnalyticsDailyPoint {
  dia: string;
  visitors: number;
  pageviews: number;
  book_opens: number;
  store_clicks: number;
}

export interface AnalyticsBookRow {
  post_id: number;
  titulo: string;
  slug: string;
  imagem_url: string | null;
  aberturas: number;
  cliques: number;
  taxa_conversao: number;
}

export interface AnalyticsPageRow {
  rota: string;
  views: number;
  unique_visitors: number;
}

export interface AnalyticsSourceRow {
  source: string;
  visitors: number;
}

export interface AnalyticsDeviceRow {
  device_type: 'mobile' | 'desktop' | 'tablet' | string;
  visitors: number;
}

export interface DashboardAnalyticsReport {
  dias: number;
  periodo: { inicio: string; fim: string };
  from_cache: boolean;
  gerado_em: string;
  resumo: {
    visitantes_hoje: number;
    visitantes_7d: number;
    visitantes_30d: number;
    visitantes_acumulado: number;
    visitantes_periodo: number;
    variacao_visitantes: number | null;
    pageviews_periodo: number;
    variacao_pageviews: number | null;
    aberturas_periodo: number;
    variacao_aberturas: number | null;
    cliques_lojas_periodo: number;
    variacao_cliques: number | null;
    taxa_conversao_pct: number;
    variacao_conversao_pp: number;
  };
  funil: {
    visitantes: number;
    viram_livro: number;
    clicaram_loja: number;
  };
  serie_diaria: AnalyticsDailyPoint[];
  livros: AnalyticsBookRow[];
  paginas: AnalyticsPageRow[];
  origens: AnalyticsSourceRow[];
  dispositivos: AnalyticsDeviceRow[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface BotChip {
  label: string;
  mensagem: string;
  estado?: Record<string, unknown>;
}

export interface BotConfigPublic {
  ativo: boolean;
  nome: string;
  saudacao: string;
  chips_iniciais: BotChip[];
}

export interface BotBookItem {
  tipo: 'livro';
  id: number;
  titulo: string;
  subtitulo?: string | null;
  slug: string;
  url: string;
  imagem_url?: string | null;
  formato?: string | null;
  destaque?: boolean;
  links_compra: BookPurchaseLink[];
  tags: TagItem[];
}

export interface BotMaterialItem {
  tipo: 'material';
  id: number;
  nome: string;
  slug?: string | null;
  material_tipo: 'lista' | 'teorico' | 'outro';
  categoria_nome: string;
  categoria_serie?: number | null;
  tamanho_bytes: number;
  download_url: string;
  preview_url: string;
  pagina_url: string;
}

export interface BotLinkItem {
  tipo: 'link' | 'faq';
  id?: number;
  titulo?: string;
  pergunta?: string;
  descricao?: string;
  url?: string;
  link_url?: string;
  link_label?: string;
  cta_label?: string;
}

export type BotResponseItem = BotBookItem | BotMaterialItem | BotLinkItem;

export interface BotReply {
  tipo: 'texto' | 'livros' | 'materiais' | 'faq' | 'contato' | 'fora_escopo';
  texto: string;
  html?: string | null;
  itens: BotResponseItem[];
  chips: BotChip[];
  confianca: number;
  intencao: string;
  fonte?: { label: string; url: string } | null;
  estado?: Record<string, unknown> | null;
  busca_url?: string | null;
}

export interface BotFaqAdminItem {
  id: number;
  pergunta: string;
  resposta: string;
  palavras_chave: string;
  sinonimos: string;
  link_label: string | null;
  link_url: string | null;
  ativo: boolean;
  ordem: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface BotUnansweredGroup {
  pergunta: string;
  vezes: number;
  ultima_vez: string;
  intencao: string;
}

export interface BotAdminMetrics {
  dias: number;
  total_mensagens: number;
  conversas_unicas: number;
  respondidas: number;
  nao_respondidas: number;
  taxa_respondidas: number;
  confianca_media: number;
  aberturas_livros: number;
  cliques_lojas: number;
  intencoes: Array<{ intencao: string; total: number }>;
}

export interface BotAdminConfig {
  feature_enabled: boolean;
  ativo: boolean;
  db_ativo: boolean;
  nome: string;
  saudacao: string;
  limiar: number;
  app_secret_ok: boolean;
}
