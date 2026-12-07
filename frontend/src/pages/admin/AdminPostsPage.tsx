import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, ExternalLink, Eye, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { ADMIN_SLUG, ApiError, adminApi } from '../../services/api';
import type { CategoryItem, PaginatedResult, PostItem } from '../../types/portal';

export const AdminPostsPage: React.FC = () => {
  const { notify } = useToast();
  const [pagination, setPagination] = useState<PaginatedResult<PostItem>>({
    items: [],
    total: 0,
    page: 1,
    perPage: 15,
    totalPages: 1,
  });
  const [categorias, setCategorias] = useState<CategoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [categoria, setCategoria] = useState(0);
  const [loading, setLoading] = useState(true);
  const [previewPost, setPreviewPost] = useState<PostItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.posts({ pagina: page, q, status, categoria });
      setPagination(res.pagination);
      setCategorias(res.categorias);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao carregar publicações.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, q, status, categoria, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (post: PostItem) => {
    if (!window.confirm(`Tem certeza que deseja excluir "${post.titulo}"?`)) return;
    try {
      const res = await adminApi.deletePost(post.id);
      notify(res.message);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao excluir.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Publicações &amp; Conteúdos</h1>
          <p className="text-sm text-slate-400 mt-1">
            Gerencie livros, cursos recomendados e curiosidades/matemágicas
          </p>
        </div>
        <Link
          to={`/${ADMIN_SLUG}/posts/novo`}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          Nova Publicação
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-[1fr,200px,160px] gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Buscar por título ou descrição..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>
        <select
          value={categoria}
          onChange={(e) => {
            setPage(1);
            setCategoria(Number(e.target.value));
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
        >
          <option value={0}>Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
              {c.serie ? ` (${c.serie}º Ano)` : ''}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
        >
          <option value="">Todos os status</option>
          <option value="publicado">Publicados</option>
          <option value="rascunho">Rascunhos</option>
          <option value="agendado">Agendados</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Título</th>
                <th className="px-5 py-3">Categoria</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Destaque</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Carregando publicações...
                  </td>
                </tr>
              ) : pagination.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Nenhuma publicação encontrada.
                  </td>
                </tr>
              ) : (
                pagination.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{item.titulo}</p>
                      <p className="text-xs font-mono text-slate-500">/{item.slug}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-sky-500/15 text-sky-300">
                        {item.categoria_nome || 'Geral'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          item.status === 'publicado'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : item.status === 'rascunho'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-violet-500/15 text-violet-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {item.destaque ? (
                        <span className="inline-flex items-center gap-1 text-amber-400 text-xs font-semibold">
                          <Star className="w-3.5 h-3.5 fill-current" /> Sim
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Não</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewPost(item)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Pré-visualizar"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <Link
                          to={`/${ADMIN_SLUG}/posts/${item.id}/editar`}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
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
              Página {pagination.page} de {pagination.totalPages} ({pagination.total} registros)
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

      {/* Preview Modal */}
      {previewPost && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewPost(null);
          }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-sky-400">
                  {previewPost.categoria_nome}
                </span>
                <h2 className="text-xl font-bold text-white mt-1">{previewPost.titulo}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {previewPost.imagem_url && (
              <img
                src={previewPost.imagem_url}
                alt={previewPost.titulo}
                className="max-h-72 rounded-xl object-contain mx-auto border border-slate-800"
              />
            )}

            {previewPost.descricao && (
              <p className="text-sm text-slate-300 leading-relaxed">{previewPost.descricao}</p>
            )}

            {previewPost.conteudo &&
              (/<[a-z][\s\S]*>/i.test(previewPost.conteudo) ? (
                <div
                  className="prose-portal text-sm text-slate-200 border-t border-slate-800 pt-4"
                  dangerouslySetInnerHTML={{ __html: previewPost.conteudo }}
                />
              ) : (
                <div className="text-sm text-slate-200 border-t border-slate-800 pt-4 whitespace-pre-line">
                  {previewPost.conteudo}
                </div>
              ))}

            {previewPost.links_compra && previewPost.links_compra.length > 0 && (
              <div className="border-t border-slate-800 pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Links de Compra Configurados
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {previewPost.links_compra.map((lnk, idx) => (
                    <a
                      key={`${lnk.store}-${idx}`}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-500 text-xs text-slate-200"
                    >
                      <span className="truncate font-semibold">{lnk.store}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {previewPost.link_externo && (
              <a
                href={previewPost.link_externo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
              >
                {previewPost.link_externo}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
