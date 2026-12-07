import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { formatBytes } from '../../components/PdfPreviewModal';
import { SeoFieldsSection } from '../../components/admin/SeoFieldsSection';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type { AttachmentItem, CategoryItem, PaginatedResult } from '../../types/portal';

export const AdminAnexosPage: React.FC = () => {
  const { notify } = useToast();
  const [pagination, setPagination] = useState<PaginatedResult<AttachmentItem>>({
    items: [],
    total: 0,
    page: 1,
    perPage: 20,
    totalPages: 1,
  });
  const [disciplinas, setDisciplinas] = useState<CategoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');
  const [serie, setSerie] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modal create/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AttachmentItem | null>(null);
  const [nome, setNome] = useState('');
  const [categoryId, setCategoryId] = useState(0);
  const [matTipo, setMatTipo] = useState<'lista' | 'teorico' | 'outro'>('lista');
  const [descricao, setDescricao] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [ordem, setOrdem] = useState(0);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.anexos({ pagina: page, q, tipo, serie });
      setPagination(res.pagination);
      setDisciplinas(res.disciplinas);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao carregar PDFs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, q, tipo, serie, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditing(null);
    setNome('');
    setCategoryId(disciplinas[0]?.id || 0);
    setMatTipo('lista');
    setDescricao('');
    setSlug('');
    setSeoTitle('');
    setSeoDescription('');
    setOrdem(0);
    setPdfFile(null);
    setModalOpen(true);
  };

  const openEditModal = (item: AttachmentItem) => {
    setEditing(item);
    setNome(item.nome);
    setCategoryId(item.category_id);
    setMatTipo(item.tipo);
    setDescricao(item.descricao || '');
    setSlug(item.slug || '');
    setSeoTitle(item.seo_title || '');
    setSeoDescription(item.seo_description || '');
    setOrdem(item.ordem || 0);
    setPdfFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && !pdfFile) {
      notify('Selecione um arquivo PDF para enviar.', 'error');
      return;
    }

    setSubmitting(true);
    const fd = new FormData();
    fd.append('nome', nome);
    fd.append('category_id', String(categoryId));
    fd.append('tipo', matTipo);
    fd.append('descricao', descricao);
    if (editing && slug.trim() !== '') fd.append('slug', slug.trim());
    fd.append('seo_title', seoTitle);
    fd.append('seo_description', seoDescription);
    fd.append('ordem', String(ordem));
    if (pdfFile) fd.append('arquivo', pdfFile);

    try {
      const res = editing ? await adminApi.updateAnexo(editing.id, fd) : await adminApi.createAnexo(fd);
      notify(res.message);
      setModalOpen(false);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao salvar PDF.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: AttachmentItem) => {
    if (!window.confirm(`Tem certeza que deseja excluir o PDF "${item.nome}" do servidor?`)) return;
    try {
      const res = await adminApi.deleteAnexo(item.id);
      notify(res.message);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao remover PDF.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Materiais Didáticos (PDF)</h1>
          <p className="text-sm text-slate-400 mt-1">
            Arquivos armazenados com segurança fora do webroot (storage/pdfs/)
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm self-start"
        >
          <Plus className="w-4 h-4" />
          Enviar Novo PDF
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-[1fr,170px,150px] gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Buscar material..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
        </div>
        <select
          value={tipo}
          onChange={(e) => {
            setPage(1);
            setTipo(e.target.value);
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        >
          <option value="">Todos os tipos</option>
          <option value="lista">Listas de Exercícios</option>
          <option value="teorico">Material Teórico</option>
          <option value="outro">Outros</option>
        </select>
        <select
          value={serie}
          onChange={(e) => {
            setPage(1);
            setSerie(Number(e.target.value));
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        >
          <option value={0}>Todas as séries</option>
          <option value={1}>1º Ano</option>
          <option value={2}>2º Ano</option>
          <option value={3}>3º Ano</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Material</th>
                <th className="px-5 py-3">Disciplina</th>
                <th className="px-5 py-3">Tipo</th>
                <th className="px-5 py-3">Tamanho</th>
                <th className="px-5 py-3">Downloads</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Carregando materiais...
                  </td>
                </tr>
              ) : pagination.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Nenhum PDF encontrado.
                  </td>
                </tr>
              ) : (
                pagination.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-white">{item.nome}</p>
                      {item.descricao && (
                        <p className="text-xs text-slate-400 line-clamp-1">{item.descricao}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-300">
                      {item.categoria_nome}
                      {item.categoria_serie ? ` (${item.categoria_serie}º)` : ''}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.tipo === 'lista'
                            ? 'bg-amber-500/15 text-amber-300'
                            : item.tipo === 'teorico'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {item.tipo === 'lista' ? 'Lista' : item.tipo === 'teorico' ? 'Teórico' : 'Outro'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs font-mono text-slate-400">
                      {formatBytes(item.tamanho)}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-sky-400">{item.downloads}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <a
                          href={`${item.preview_url}&no_count=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Abrir PDF"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>
              Página {pagination.page} de {pagination.totalPages} ({pagination.total} PDFs)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white"
              >
                ← Anterior
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white"
              >
                Próxima →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Upload / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-slate-900 border border-slate-800 rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-white">
                {editing ? 'Editar Material PDF' : 'Enviar Novo Material PDF'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nome do Material *</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Lista 01 — Cinemática Escalar"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Disciplina *</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value={0}>Selecione...</option>
                  {disciplinas.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nome}
                      {d.serie ? ` (${d.serie}º Ano)` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tipo *</label>
                <select
                  value={matTipo}
                  onChange={(e) => setMatTipo(e.target.value as typeof matTipo)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="lista">Lista de Exercícios</option>
                  <option value="teorico">Material Teórico</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Arquivo PDF {editing ? '(opcional — deixe em branco para manter o atual)' : '(até 50MB) *'}
              </label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 hover:border-sky-400 bg-slate-950 p-5 cursor-pointer transition-colors">
                <Upload className="w-6 h-6 text-sky-400 mb-2" />
                <span className="text-xs text-slate-300">
                  {pdfFile ? pdfFile.name : 'Clique para selecionar um arquivo .pdf'}
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Descrição</label>
              <textarea
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ordem</label>
              <input
                type="number"
                min={0}
                value={ordem}
                onChange={(e) => setOrdem(Number(e.target.value))}
                className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <SeoFieldsSection
              basePath="/materiais/"
              slug={slug}
              onSlugChange={setSlug}
              showSlugField={Boolean(editing)}
              defaultTitle={nome ? `${nome} — Portal Prof. Richard` : ''}
              defaultDescription={descricao}
              seoTitle={seoTitle}
              seoDescription={seoDescription}
              onSeoTitleChange={setSeoTitle}
              onSeoDescriptionChange={setSeoDescription}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm"
              >
                {submitting ? 'Enviando...' : editing ? 'Salvar Alterações' : 'Fazer Upload'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
