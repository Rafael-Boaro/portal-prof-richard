import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type {
  BotAdminConfig,
  BotAdminMetrics,
  BotFaqAdminItem,
  BotReply,
  BotUnansweredGroup,
} from '../../types/portal';

interface FaqFormState {
  id: number | null;
  pergunta: string;
  resposta: string;
  palavras_chave: string;
  sinonimos: string;
  link_label: string;
  link_url: string;
  ativo: boolean;
  ordem: number;
}

const EMPTY_FAQ: FaqFormState = {
  id: null,
  pergunta: '',
  resposta: '',
  palavras_chave: '',
  sinonimos: '',
  link_label: '',
  link_url: '',
  ativo: true,
  ordem: 10,
};

export const AdminAssistentePage: React.FC = () => {
  const { notify } = useToast();
  const [dias, setDias] = useState<7 | 30 | 90>(30);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const [config, setConfig] = useState<BotAdminConfig | null>(null);
  const [ativo, setAtivo] = useState(true);
  const [nome, setNome] = useState('Assistente do Prof. Richard');
  const [saudacao, setSaudacao] = useState('');
  const [limiar, setLimiar] = useState('0.35');
  const [savingConfig, setSavingConfig] = useState(false);

  const [faqs, setFaqs] = useState<BotFaqAdminItem[]>([]);
  const [unanswered, setUnanswered] = useState<BotUnansweredGroup[]>([]);
  const [metrics, setMetrics] = useState<BotAdminMetrics | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [faqForm, setFaqForm] = useState<FaqFormState>(EMPTY_FAQ);
  const [savingFaq, setSavingFaq] = useState(false);

  const [testQuery, setTestQuery] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    tempo_ms: number;
    resultado: BotReply & { respondida?: boolean };
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.assistente(dias);
      setUnavailable(false);
      setConfig(res.config);
      setAtivo(res.config.db_ativo);
      setNome(res.config.nome);
      setSaudacao(res.config.saudacao);
      setLimiar(String(res.config.limiar));
      setFaqs(res.faqs);
      setUnanswered(res.sem_resposta);
      setMetrics(res.metricas);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setUnavailable(true);
      } else {
        notify(err instanceof Error ? err.message : 'Erro ao carregar dados do Assistente.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [dias, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await adminApi.updateAssistenteConfig({
        ativo,
        nome,
        saudacao,
        limiar: Number(limiar) || 0.35,
      });
      setConfig(res.config);
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar configurações.', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const openCreateFaq = (prefillPergunta = '') => {
    setFaqForm({
      ...EMPTY_FAQ,
      pergunta: prefillPergunta,
      ordem: faqs.length + 1,
    });
    setModalOpen(true);
  };

  const openEditFaq = (faq: BotFaqAdminItem) => {
    setFaqForm({
      id: faq.id,
      pergunta: faq.pergunta,
      resposta: faq.resposta,
      palavras_chave: faq.palavras_chave,
      sinonimos: faq.sinonimos,
      link_label: faq.link_label || '',
      link_url: faq.link_url || '',
      ativo: faq.ativo,
      ordem: faq.ordem,
    });
    setModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFaq(true);
    try {
      const payload = {
        pergunta: faqForm.pergunta,
        resposta: faqForm.resposta,
        palavras_chave: faqForm.palavras_chave,
        sinonimos: faqForm.sinonimos,
        link_label: faqForm.link_label,
        link_url: faqForm.link_url,
        ativo: faqForm.ativo,
        ordem: Number(faqForm.ordem) || 0,
      };
      if (faqForm.id) {
        const res = await adminApi.updateAssistenteFaq(faqForm.id, payload);
        notify(res.message);
      } else {
        const res = await adminApi.createAssistenteFaq(payload);
        notify(res.message);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar FAQ.', 'error');
    } finally {
      setSavingFaq(false);
    }
  };

  const handleDeleteFaq = async (faq: BotFaqAdminItem) => {
    if (!window.confirm(`Excluir a FAQ "${faq.pergunta}"?`)) return;
    try {
      const res = await adminApi.deleteAssistenteFaq(faq.id);
      notify(res.message);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir FAQ.', 'error');
    }
  };

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQuery.trim()) return;
    setTesting(true);
    try {
      const res = await adminApi.testarAssistente(testQuery.trim());
      setTestResult({ tempo_ms: res.tempo_ms, resultado: res.resultado });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao testar pergunta.', 'error');
    } finally {
      setTesting(false);
    }
  };

  if (unavailable) {
    return (
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-2">
        <Bot className="w-8 h-8 text-slate-500 mx-auto" />
        <h1 className="text-xl font-bold text-white">Assistente desativado no servidor</h1>
        <p className="text-sm text-slate-400">
          Defina <code className="text-sky-400">BOT_ENABLED=true</code> no arquivo <code className="text-sky-400">.env</code> para habilitar este módulo.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-sky-400" />
            Assistente do Prof. Richard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Motor baseado em regras sobre o acervo real do portal, base de FAQ, perguntas sem resposta e métricas.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900 border border-slate-800 p-1 self-start">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDias(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                dias === d ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {d} dias
            </button>
          ))}
        </div>
      </div>

      {config && !config.app_secret_ok && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-4 flex items-start gap-3 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>APP_SECRET vazio:</strong> o assistente permanece pausado até que <code>APP_SECRET</code> seja configurado no <code>.env</code>.
          </div>
        </div>
      )}

      {/* Métricas */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Conversas ({dias}d)</span>
              <MessageSquare className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{metrics.conversas_unicas}</p>
            <p className="text-xs text-slate-400 mt-1">{metrics.total_mensagens} mensagens</p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Taxa respondida</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{metrics.taxa_respondidas}%</p>
            <p className="text-xs text-slate-400 mt-1">
              {metrics.respondidas} ok / {metrics.nao_respondidas} sem resposta
            </p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Aberturas de livros</span>
              <Bot className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{metrics.aberturas_livros}</p>
            <p className="text-xs text-slate-400 mt-1">Origem: assistente</p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Cliques em lojas</span>
              <ShoppingBag className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-2">{metrics.cliques_lojas}</p>
            <p className="text-xs text-slate-400 mt-1">Conversões via bot</p>
          </div>
        </div>
      )}

      {/* Configurações + Simulador */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSaveConfig} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <h2 className="font-bold text-white text-base">Configurações do Assistente</h2>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded accent-sky-500"
            />
            <span className="text-sm text-slate-200 font-medium">
              Assistente ativo no portal público
            </span>
          </label>

          <div className="grid sm:grid-cols-[1fr,130px] gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nome exibido</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={80}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Limiar (0.10–0.90)</label>
              <input
                type="number"
                step="0.05"
                min="0.10"
                max="0.90"
                value={limiar}
                onChange={(e) => setLimiar(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Saudação inicial</label>
            <textarea
              rows={3}
              value={saudacao}
              onChange={(e) => setSaudacao(e.target.value)}
              maxLength={400}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingConfig ? 'Salvando...' : 'Salvar configurações'}
          </button>
        </form>

        {/* Testar Pergunta */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <h2 className="font-bold text-white text-base flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-sky-400" />
            Testar pergunta (sem gravar logs)
          </h2>

          <form onSubmit={handleTest} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={testQuery}
              onChange={(e) => setTestQuery(e.target.value)}
              placeholder="Ex.: Onde comprar o livro de Cálculo? ou Quanto é 2+2?"
              maxLength={300}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <button
              type="submit"
              disabled={testing || !testQuery.trim()}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shrink-0 disabled:opacity-50"
            >
              {testing ? 'Testando...' : 'Testar pergunta'}
            </button>
          </form>

          {testResult && (
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono">
                  intencao: {testResult.resultado.intencao}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                  confianca: {testResult.resultado.confianca}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                  tipo: {testResult.resultado.tipo}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                  {testResult.tempo_ms} ms
                </span>
              </div>
              <p className="text-slate-200 text-sm leading-relaxed">{testResult.resultado.texto}</p>
              {testResult.resultado.fonte && (
                <p className="text-slate-400">
                  Fonte: <span className="text-sky-400">{testResult.resultado.fonte.label}</span> ({testResult.resultado.fonte.url})
                </p>
              )}
              {testResult.resultado.itens.length > 0 && (
                <p className="text-slate-400">
                  Itens retornados: <strong className="text-white">{testResult.resultado.itens.length}</strong>
                </p>
              )}
            </div>
          )}

          {metrics && metrics.intencoes.length > 0 && (
            <div className="pt-2 border-t border-slate-800">
              <p className="text-xs font-semibold text-slate-400 mb-2">Intenções mais comuns ({dias}d)</p>
              <div className="flex flex-wrap gap-1.5">
                {metrics.intencoes.map((it) => (
                  <span
                    key={it.intencao}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300"
                  >
                    {it.intencao}: <strong className="text-white">{it.total}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Perguntas sem resposta */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-white text-base flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            Perguntas sem resposta ({dias} dias)
          </h2>
          <span className="text-xs text-slate-400">Dados pessoais já mascarados</span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Carregando...</p>
        ) : unanswered.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhuma pergunta sem resposta registrada neste período.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2 pr-3">Pergunta (mascarada)</th>
                  <th className="py-2 px-3">Frequência</th>
                  <th className="py-2 px-3">Última vez</th>
                  <th className="py-2 pl-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {unanswered.map((u, idx) => (
                  <tr key={`${u.pergunta}-${idx}`} className="hover:bg-slate-800/30">
                    <td className="py-2.5 pr-3 text-slate-200 max-w-md break-words">{u.pergunta}</td>
                    <td className="py-2.5 px-3 font-semibold text-amber-300">{u.vezes}×</td>
                    <td className="py-2.5 px-3 text-xs text-slate-400 whitespace-nowrap">{u.ultima_vez}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => openCreateFaq(u.pergunta)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Criar FAQ a partir desta
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CRUD da Base de FAQ */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-white text-base">Base de Conhecimento (FAQ)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cadastre respostas oficiais com palavras-chave, sinônimos e link interno opcional.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateFaq('')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm self-start"
          >
            <Plus className="w-4 h-4" />
            Nova FAQ
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2 pr-3">Ordem</th>
                <th className="py-2 px-3">Pergunta</th>
                <th className="py-2 px-3">Link</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {faqs.map((faq) => (
                <tr key={faq.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-3 font-mono text-slate-400">{faq.ordem}</td>
                  <td className="py-2.5 px-3">
                    <p className="font-medium text-white">{faq.pergunta}</p>
                    {faq.palavras_chave && (
                      <p className="text-xs text-slate-400 truncate max-w-md">{faq.palavras_chave}</p>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-sky-400 font-mono">{faq.link_url || '—'}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        faq.ativo ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {faq.ativo ? 'Ativa' : 'Oculta'}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => openEditFaq(faq)}
                      className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
                      aria-label={`Editar ${faq.pergunta}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/15"
                      aria-label={`Excluir ${faq.pergunta}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Criar / Editar FAQ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSaveFaq}
            className="bg-slate-900 border border-slate-800 rounded-t-2xl sm:rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-white">
                {faqForm.id ? 'Editar FAQ' : 'Nova FAQ do Assistente'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Pergunta *</label>
              <input
                type="text"
                required
                value={faqForm.pergunta}
                onChange={(e) => setFaqForm((f) => ({ ...f, pergunta: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Resposta (texto ou HTML simples) *</label>
              <textarea
                required
                rows={4}
                value={faqForm.resposta}
                onChange={(e) => setFaqForm((f) => ({ ...f, resposta: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Palavras-chave</label>
                <input
                  type="text"
                  value={faqForm.palavras_chave}
                  onChange={(e) => setFaqForm((f) => ({ ...f, palavras_chave: e.target.value }))}
                  placeholder="baixar pdf lista gratuito"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Sinônimos</label>
                <input
                  type="text"
                  value={faqForm.sinonimos}
                  onChange={(e) => setFaqForm((f) => ({ ...f, sinonimos: e.target.value }))}
                  placeholder="apostila, download, imprimir"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Texto do link (opcional)</label>
                <input
                  type="text"
                  value={faqForm.link_label}
                  onChange={(e) => setFaqForm((f) => ({ ...f, link_label: e.target.value }))}
                  placeholder="Ver vitrine de livros"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Caminho interno (começa com /)</label>
                <input
                  type="text"
                  value={faqForm.link_url}
                  onChange={(e) => setFaqForm((f) => ({ ...f, link_url: e.target.value }))}
                  placeholder="/livros"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={faqForm.ativo}
                  onChange={(e) => setFaqForm((f) => ({ ...f, ativo: e.target.checked }))}
                  className="w-4 h-4 accent-sky-500"
                />
                Ativa
              </label>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400">Ordem:</label>
                <input
                  type="number"
                  value={faqForm.ordem}
                  onChange={(e) => setFaqForm((f) => ({ ...f, ordem: Number(e.target.value) || 0 }))}
                  className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingFaq}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold disabled:opacity-50"
              >
                {savingFaq ? 'Salvando...' : 'Salvar FAQ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
