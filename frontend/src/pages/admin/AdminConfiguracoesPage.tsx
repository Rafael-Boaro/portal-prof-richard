import React, { useEffect, useState } from 'react';
import { Globe, Save, Search, Tag } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type { TagMetaItem } from '../../types/portal';

export const AdminConfiguracoesPage: React.FC = () => {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingTagId, setSavingTagId] = useState<number | null>(null);

  const [siteNome, setSiteNome] = useState('Portal Prof. Richard');
  const [siteDesc, setSiteDesc] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [gscCode, setGscCode] = useState('');
  const [bingCode, setBingCode] = useState('');
  const [analyticsId, setAnalyticsId] = useState('');

  const [temas, setTemas] = useState<TagMetaItem[]>([]);

  useEffect(() => {
    adminApi
      .configuracoes()
      .then((res) => {
        setSiteNome(res.settings.site_nome || 'Portal Prof. Richard');
        setSiteDesc(res.settings.site_descricao || '');
        setContatoEmail(res.settings.contato_email || '');
        setGscCode(res.settings.seo_gsc_verification || '');
        setBingCode(res.settings.seo_bing_verification || '');
        setAnalyticsId(res.settings.seo_analytics_id || '');
        setTemas(res.temas || []);
      })
      .catch((err) => {
        notify(err instanceof ApiError ? err.message : 'Erro ao carregar configurações.', 'error');
      })
      .finally(() => setLoading(false));
  }, [notify]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminApi.updateConfiguracoes({
        site_nome: siteNome,
        site_descricao: siteDesc,
        contato_email: contatoEmail,
        seo_gsc_verification: gscCode,
        seo_bing_verification: bingCode,
        seo_analytics_id: analyticsId,
      });
      notify(res.message);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao salvar configurações.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateLocalTema = (
    id: number,
    field: 'descricao' | 'seo_title' | 'seo_description',
    value: string
  ) => {
    setTemas((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const handleSaveTema = async (tema: TagMetaItem) => {
    setSavingTagId(tema.id);
    try {
      const res = await adminApi.updateTemaSeo(tema.id, {
        descricao: tema.descricao || '',
        seo_title: tema.seo_title || '',
        seo_description: tema.seo_description || '',
      });
      setTemas(res.temas);
      notify(`Tema "${tema.nome}" atualizado!`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao salvar tema.', 'error');
    } finally {
      setSavingTagId(null);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-400">Carregando configurações...</p>;
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Configurações &amp; SEO</h1>
        <p className="text-sm text-slate-400 mt-1">
          Códigos de verificação para Google Search Console e Bing Webmaster (injetados sem redeploy) e textos das páginas temáticas de livros.
        </p>
      </div>

      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-sky-400" />
          <h2 className="font-bold text-base text-white">Verificação de Buscadores &amp; Identidade</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfg-nome" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Nome do Portal
            </label>
            <input
              id="cfg-nome"
              type="text"
              required
              value={siteNome}
              onChange={(e) => setSiteNome(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="cfg-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
              E-mail de contato público
            </label>
            <input
              id="cfg-email"
              type="email"
              value={contatoEmail}
              onChange={(e) => setContatoEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cfg-desc" className="block text-xs font-semibold text-slate-300 mb-1.5">
            Descrição institucional padrão
          </label>
          <textarea
            id="cfg-desc"
            rows={2}
            value={siteDesc}
            onChange={(e) => setSiteDesc(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
          <div>
            <label htmlFor="cfg-gsc" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Google Search Console (valor da meta <code>google-site-verification</code>)
            </label>
            <input
              id="cfg-gsc"
              type="text"
              value={gscCode}
              onChange={(e) => setGscCode(e.target.value)}
              placeholder="Cole apenas o código content=..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
            />
          </div>

          <div>
            <label htmlFor="cfg-bing" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Bing Webmaster Tools (valor da meta <code>msvalidate.01</code>)
            </label>
            <input
              id="cfg-bing"
              type="text"
              value={bingCode}
              onChange={(e) => setBingCode(e.target.value)}
              placeholder="Cole apenas o código content=..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cfg-ga" className="block text-xs font-semibold text-slate-300 mb-1.5">
            ID de Analytics externo (opcional — ex.: G-XXXXXXXXXX; deixe vazio para manter apenas a coleta própria sem cookies)
          </label>
          <input
            id="cfg-ga"
            type="text"
            value={analyticsId}
            onChange={(e) => setAnalyticsId(e.target.value)}
            placeholder="Opcional (deixe em branco)"
            className="w-full sm:w-80 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </form>

      {/* Textos das Landing Pages de Tema (/livros/tema/{tag}) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-base text-white">
              Landing Pages de Temas (/livros/tema/&#123;tag&#125;)
            </h2>
          </div>
          <span className="text-xs text-slate-400">{temas.length} temas ativos</span>
        </div>

        <div className="space-y-4">
          {temas.map((tema) => (
            <div
              key={tema.id}
              className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">{tema.nome}</span>
                  <span className="text-xs font-mono text-sky-400">/livros/tema/{tema.slug}</span>
                </div>
                <span className="text-xs text-slate-400">
                  {tema.livros_count ?? 0} livro(s)
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Texto introdutório da página do tema
                </label>
                <textarea
                  rows={2}
                  value={tema.descricao || ''}
                  onChange={(e) => updateLocalTema(tema.id, 'descricao', e.target.value)}
                  placeholder="Explique para quem são os livros deste tema..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={tema.seo_title || ''}
                  onChange={(e) => updateLocalTema(tema.id, 'seo_title', e.target.value)}
                  placeholder={`Título SEO (padrão: Livros de ${tema.nome})`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <input
                  type="text"
                  value={tema.seo_description || ''}
                  onChange={(e) => updateLocalTema(tema.id, 'seo_description', e.target.value)}
                  placeholder="Meta description personalizada (opcional)"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <a
                  href={`/livros/tema/${encodeURIComponent(tema.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Abrir página do tema
                </a>
                <button
                  type="button"
                  disabled={savingTagId === tema.id}
                  onClick={() => void handleSaveTema(tema)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingTagId === tema.id ? 'Salvando...' : 'Salvar Tema'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
