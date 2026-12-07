import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  Eye,
  FileDown,
  FileText,
  Globe,
  Mail,
  Monitor,
  MousePointerClick,
  Percent,
  Plus,
  RefreshCw,
  Shield,
  ShoppingBag,
  Smartphone,
  Store,
  Tablet,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AnalyticsTrendChart } from '../../components/admin/AnalyticsTrendChart';
import { ADMIN_SLUG, adminApi } from '../../services/api';
import type {
  AnalyticsBookRow,
  AuditLogItem,
  ClickReportSummary,
  DashboardAnalyticsReport,
} from '../../types/portal';

type PeriodDays = 1 | 7 | 30 | 90;
type BookSortKey = 'titulo' | 'aberturas' | 'cliques' | 'taxa_conversao';

const PERIOD_OPTIONS: Array<{ days: PeriodDays; label: string }> = [
  { days: 1, label: 'Hoje' },
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
];

const DeltaBadge: React.FC<{ value: number | null | undefined; suffix?: string }> = ({
  value,
  suffix = '%',
}) => {
  if (value === null || value === undefined) return null;
  const positive = value > 0;
  const negative = value < 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
        positive
          ? 'bg-emerald-500/15 text-emerald-300'
          : negative
            ? 'bg-rose-500/15 text-rose-300'
            : 'bg-slate-800 text-slate-400'
      }`}
    >
      {positive ? '+' : ''}
      {value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
      {suffix}
    </span>
  );
};

export const AdminDashboardPage: React.FC = () => {
  const [days, setDays] = useState<PeriodDays>(30);
  const [stats, setStats] = useState({
    posts_publicados: 0,
    posts_rascunhos: 0,
    posts_total: 0,
    anexos_total: 0,
    downloads_total: 0,
    mensagens_nao_lidas: 0,
    cliques_compra_30d: 0,
  });
  const [clickReport, setClickReport] = useState<ClickReportSummary>({
    dias: 30,
    total_periodo: 0,
    total_geral: 0,
    por_livro: [],
    por_loja: [],
  });
  const [analytics, setAnalytics] = useState<DashboardAnalyticsReport | null>(null);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [sortKey, setSortKey] = useState<BookSortKey>('cliques');
  const [sortAsc, setSortAsc] = useState(false);

  const loadDashboard = useCallback(async (selectedDays: PeriodDays, bypassCache = false) => {
    if (bypassCache) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await adminApi.dashboard(selectedDays, bypassCache);
      setStats({
        ...res.stats,
        cliques_compra_30d: res.stats.cliques_compra_30d ?? 0,
      });
      if (res.cliquesCompra) setClickReport(res.cliquesCompra);
      if (res.analytics) setAnalytics(res.analytics);
      setLogs(res.recentLogs);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(days, false);
  }, [days, loadDashboard]);

  const sortedBooks = useMemo<AnalyticsBookRow[]>(() => {
    const list = [...(analytics?.livros || [])];
    list.sort((a, b) => {
      const mul = sortAsc ? 1 : -1;
      if (sortKey === 'titulo') {
        return a.titulo.localeCompare(b.titulo, 'pt-BR') * mul;
      }
      return (a[sortKey] - b[sortKey]) * mul;
    });
    return list;
  }, [analytics, sortKey, sortAsc]);

  const toggleSort = (key: BookSortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(key === 'titulo');
    }
  };

  const resumo = analytics?.resumo;
  const funil = analytics?.funil;
  const totalSources = Math.max(
    1,
    (analytics?.origens || []).reduce((acc, s) => acc + s.visitors, 0)
  );
  const totalDevices = Math.max(
    1,
    (analytics?.dispositivos || []).reduce((acc, d) => acc + d.visitors, 0)
  );
  const maxStoreClicks = Math.max(1, ...clickReport.por_loja.map((s) => s.cliques));

  const funnelPctBook =
    funil && funil.visitantes > 0
      ? Math.round((funil.viram_livro / funil.visitantes) * 100)
      : 0;
  const funnelPctStore =
    funil && funil.visitantes > 0
      ? Math.round((funil.clicaram_loja / funil.visitantes) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Cabeçalho + Seletor de Período + Ações */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Visão Geral &amp; Estatísticas</h1>
          <p className="text-sm text-slate-400 mt-1">
            Audiência anônima (sem cookies), funil de livros, cliques em lojas e auditoria
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Selecionar período das estatísticas"
            className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-xl bg-slate-900 border border-slate-800 p-1"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setDays(opt.days)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  days === opt.days
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(days, true)}
            disabled={refreshing}
            title="Atualizar ignorando o cache de 5 minutos"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>

          <a
            href={adminApi.dashboardCsvUrl(days)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            Exportar CSV
          </a>

          <Link
            to={`/${ADMIN_SLUG}/posts/novo`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Novo Livro
          </Link>
        </div>
      </div>

      {/* KPIs de Audiência e Conversão */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {loading ? (
          [1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse" />
          ))
        ) : (
          <>
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">
                  Visitantes ({days === 1 ? 'Hoje' : `${days}d`})
                </span>
                <Users className="w-4 h-4 text-sky-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-sky-400">
                  {(resumo?.visitantes_periodo ?? 0).toLocaleString('pt-BR')}
                </p>
                <DeltaBadge value={resumo?.variacao_visitantes} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 font-mono">
                Hoje: {resumo?.visitantes_hoje ?? 0} &bull; 7d: {resumo?.visitantes_7d ?? 0} &bull; 30d: {resumo?.visitantes_30d ?? 0}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">Visualizações</span>
                <Eye className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-indigo-300">
                  {(resumo?.pageviews_periodo ?? 0).toLocaleString('pt-BR')}
                </p>
                <DeltaBadge value={resumo?.variacao_pageviews} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Acumulado: {(resumo?.visitantes_acumulado ?? 0).toLocaleString('pt-BR')} visit.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">Aberturas de Livros</span>
                <BookOpen className="w-4 h-4 text-violet-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-violet-300">
                  {(resumo?.aberturas_periodo ?? 0).toLocaleString('pt-BR')}
                </p>
                <DeltaBadge value={resumo?.variacao_aberturas} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Cards, modal e /livros/slug
              </p>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">Cliques em Lojas</span>
                <ShoppingBag className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-300">
                  {(resumo?.cliques_lojas_periodo ?? 0).toLocaleString('pt-BR')}
                </p>
                <DeltaBadge value={resumo?.variacao_cliques} />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                {clickReport.total_geral.toLocaleString('pt-BR')} acumulado
              </p>
            </div>

            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">Taxa de Conversão</span>
                <Percent className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                  {(resumo?.taxa_conversao_pct ?? 0).toLocaleString('pt-BR', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                  %
                </p>
                <DeltaBadge value={resumo?.variacao_conversao_pp} suffix=" p.p." />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Cliques em lojas ÷ aberturas
              </p>
            </div>
          </>
        )}
      </div>

      {/* Gráfico Diário + Funil de Conversão */}
      <div className="grid lg:grid-cols-[1.65fr,1fr] gap-6">
        <div className="min-w-0 rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-400" />
              <h2 className="font-bold text-base text-white">
                Evolução Diária ({days === 1 ? 'Hoje' : `últimos ${days} dias`})
              </h2>
            </div>
            {analytics?.from_cache && (
              <span className="text-[11px] font-mono text-slate-500">cache 5min</span>
            )}
          </div>
          {loading ? (
            <div className="h-52 rounded-xl bg-slate-950 animate-pulse" />
          ) : (
            <AnalyticsTrendChart data={analytics?.serie_diaria || []} />
          )}
        </div>

        <div className="min-w-0 rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <MousePointerClick className="w-4 h-4 text-amber-400" />
              <h2 className="font-bold text-base text-white">Funil de Livros</h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  label: '1. Visitantes no portal',
                  value: funil?.visitantes ?? 0,
                  pct: 100,
                  bar: 'from-sky-500 to-sky-400',
                },
                {
                  label: '2. Abriram algum livro',
                  value: funil?.viram_livro ?? 0,
                  pct: funnelPctBook,
                  bar: 'from-violet-500 to-violet-400',
                },
                {
                  label: '3. Clicaram numa loja',
                  value: funil?.clicaram_loja ?? 0,
                  pct: funnelPctStore,
                  bar: 'from-amber-500 to-amber-300',
                },
              ].map((step) => (
                <div key={step.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{step.label}</span>
                    <span className="font-mono text-slate-300">
                      <strong className="text-white">{step.value.toLocaleString('pt-BR')}</strong>{' '}
                      <span className="text-slate-500">({step.pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${step.bar}`}
                      style={{ width: `${Math.max(step.value > 0 ? 6 : 0, Math.min(100, step.pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
            <div className="min-w-0 rounded-xl bg-slate-950 p-2 sm:p-2.5">
              <p className="font-mono text-sm font-bold text-sky-400">{stats.posts_publicados}</p>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Posts</p>
            </div>
            <div className="min-w-0 rounded-xl bg-slate-950 p-2 sm:p-2.5">
              <p className="font-mono text-sm font-bold text-emerald-400 truncate">
                {stats.downloads_total.toLocaleString('pt-BR')}
              </p>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">PDFs baixados</p>
            </div>
            <Link
              to={`/${ADMIN_SLUG}/mensagens`}
              className="min-w-0 rounded-xl bg-slate-950 hover:bg-slate-800/80 p-2 sm:p-2.5 transition-colors"
            >
              <p className="font-mono text-sm font-bold text-rose-300">{stats.mensagens_nao_lidas}</p>
              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Mensagens</p>
            </Link>
          </div>
        </div>
      </div>

      {/* Tabela Ordenável de Livros (Aberturas, Cliques e Taxa de Conversão) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-base text-white">Desempenho por Livro</h2>
          </div>
          <span className="text-xs text-slate-400">Clique nas colunas para ordenar</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                {(
                  [
                    { key: 'titulo', label: 'Livro' },
                    { key: 'aberturas', label: 'Aberturas' },
                    { key: 'cliques', label: 'Cliques em Lojas' },
                    { key: 'taxa_conversao', label: 'Conversão' },
                  ] as Array<{ key: BookSortKey; label: string }>
                ).map((col) => (
                  <th key={col.key} className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span>{col.label}</span>
                      {sortKey === col.key &&
                        (sortAsc ? (
                          <ArrowUp className="w-3 h-3 text-amber-400" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-amber-400" />
                        ))}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    Carregando desempenho dos livros...
                  </td>
                </tr>
              ) : sortedBooks.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    Nenhum livro publicado encontrado.
                  </td>
                </tr>
              ) : (
                sortedBooks.map((bk) => (
                  <tr key={bk.post_id} className="hover:bg-slate-800/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        {bk.imagem_url && (
                          <img
                            src={bk.imagem_url}
                            alt=""
                            className="w-8 h-10 rounded object-cover border border-slate-700 shrink-0"
                          />
                        )}
                        <Link
                          to={`/livros/${encodeURIComponent(bk.slug)}`}
                          target="_blank"
                          className="font-medium text-slate-100 hover:text-amber-300 line-clamp-1"
                        >
                          {bk.titulo}
                        </Link>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-violet-300">
                      {bk.aberturas.toLocaleString('pt-BR')}
                    </td>
                    <td className="px-5 py-3 font-mono font-bold text-amber-300">
                      {bk.cliques.toLocaleString('pt-BR')}
                    </td>
                    <td className="px-5 py-3 font-mono text-emerald-400">
                      {bk.taxa_conversao.toLocaleString('pt-BR', {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })}
                      %
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Páginas mais vistas + Origens + Dispositivos + Lojas */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Páginas mais vistas */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-sky-400" />
            <h2 className="font-bold text-base text-white">Páginas mais vistas</h2>
          </div>
          {(analytics?.paginas || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Nenhuma visualização registrada neste período.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800 text-xs sm:text-sm">
              {(analytics?.paginas || []).slice(0, 10).map((pg) => (
                <li key={pg.rota} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="font-mono text-slate-200 truncate">{pg.rota}</span>
                  <span className="font-mono text-sky-300 shrink-0">
                    {pg.views.toLocaleString('pt-BR')} views
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Origem do tráfego */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-4 h-4 text-emerald-400" />
            <h2 className="font-bold text-base text-white">Origem do tráfego</h2>
          </div>
          {(analytics?.origens || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Sem dados de origem neste período.
            </p>
          ) : (
            <div className="space-y-3">
              {(analytics?.origens || []).map((orig) => {
                const pct = Math.round((orig.visitors / totalSources) * 100);
                return (
                  <div key={orig.source} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="capitalize text-slate-200 font-medium">{orig.source}</span>
                      <span className="font-mono text-emerald-300">
                        {orig.visitors} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dispositivos */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Smartphone className="w-4 h-4 text-violet-400" />
            <h2 className="font-bold text-base text-white">Dispositivos</h2>
          </div>
          {(analytics?.dispositivos || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Sem dados de dispositivos neste período.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(analytics?.dispositivos || []).map((dev) => {
                const pct = Math.round((dev.visitors / totalDevices) * 100);
                const Icon =
                  dev.device_type === 'mobile'
                    ? Smartphone
                    : dev.device_type === 'tablet'
                      ? Tablet
                      : Monitor;
                const label =
                  dev.device_type === 'mobile'
                    ? 'Celular'
                    : dev.device_type === 'tablet'
                      ? 'Tablet'
                      : 'Desktop';
                return (
                  <div
                    key={dev.device_type}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-center"
                  >
                    <Icon className="w-5 h-5 text-violet-400 mx-auto mb-2" />
                    <p className="font-mono text-lg font-bold text-white">{pct}%</p>
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">{dev.visitors}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Cliques por Loja */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Store className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-base text-white">Cliques por Loja</h2>
          </div>
          {clickReport.por_loja.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Sem cliques registrados por loja neste período.
            </p>
          ) : (
            <div className="space-y-3">
              {clickReport.por_loja.map((st) => {
                const pct = Math.max(6, Math.round((st.cliques / maxStoreClicks) * 100));
                return (
                  <div key={st.loja} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200 font-medium">{st.loja}</span>
                      <span className="font-mono text-amber-300 font-bold">{st.cliques}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500">
            Privacidade LGPD: sem cookies, sem IP puro (hash diário HMAC-SHA256) e exclusão automática de robôs e sessões do administrador.
          </p>
        </div>
      </div>

      {/* Audit Log */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-400" />
            <h2 className="font-bold text-base text-white">Atividade Recente (Audit Log)</h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Download className="w-3.5 h-3.5 text-emerald-400" /> {stats.anexos_total} PDFs
            </span>
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-rose-300" /> {stats.mensagens_nao_lidas} não lidas
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Data/Hora</th>
                <th className="px-5 py-3">Responsável</th>
                <th className="px-5 py-3">Ação</th>
                <th className="px-5 py-3">Alvo</th>
                <th className="px-5 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    {loading ? 'Carregando logs...' : 'Nenhum evento registrado até o momento.'}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="px-5 py-3 text-xs font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at.replace(' ', 'T')).toLocaleString('pt-BR')}
                    </td>
                    <td className="px-5 py-3 font-medium text-white">
                      {log.admin_nome || 'Sistema'}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-sky-500/15 text-sky-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">
                      {log.target_type ? `${log.target_type} #${log.target_id ?? 0}` : '—'}
                    </td>
                    <td className="px-5 py-3 text-xs font-mono text-slate-400">{log.ip}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
