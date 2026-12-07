import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type { CategoryItem } from '../../types/portal';

export const AdminCategoriasPage: React.FC = () => {
  const { notify } = useToast();
  const [categorias, setCategorias] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'disciplina' | 'colecao'>('disciplina');
  const [serie, setSerie] = useState<string>('');
  const [ordem, setOrdem] = useState(0);
  const [saving, setSaving] = useState(false);

  // Edit modal
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editTipo, setEditTipo] = useState<'disciplina' | 'colecao'>('disciplina');
  const [editSerie, setEditSerie] = useState<string>('');
  const [editOrdem, setEditOrdem] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.categorias();
      setCategorias(res.categorias);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao carregar categorias.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.createCategoria({
        nome,
        tipo,
        serie: serie ? Number(serie) : null,
        ordem,
      });
      notify(res.message);
      setNome('');
      setOrdem(0);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao criar categoria.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setEditNome(cat.nome);
    setEditTipo(cat.tipo);
    setEditSerie(cat.serie ? String(cat.serie) : '');
    setEditOrdem(cat.ordem);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const res = await adminApi.updateCategoria(editing.id, {
        nome: editNome,
        tipo: editTipo,
        serie: editSerie ? Number(editSerie) : null,
        ordem: editOrdem,
      });
      notify(res.message);
      setEditing(null);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao atualizar.', 'error');
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!window.confirm(`Deseja excluir a categoria "${cat.nome}"?`)) return;
    try {
      const res = await adminApi.deleteCategoria(cat.id);
      notify(res.message);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao excluir categoria.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Categorias &amp; Disciplinas</h1>
        <p className="text-sm text-slate-400 mt-1">
          Organização curricular do Ensino Médio e coleções de publicações
        </p>
      </div>

      <div className="grid lg:grid-cols-[340px,1fr] gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
        >
          <h2 className="font-bold text-base text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-sky-400" />
            Nova Categoria
          </h2>

          <div>
            <label htmlFor="cat-nome" className="block text-xs font-semibold text-slate-300 mb-1">
              Nome *
            </label>
            <input
              id="cat-nome"
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Química, Geometria..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cat-tipo" className="block text-xs font-semibold text-slate-300 mb-1">
                Tipo
              </label>
              <select
                id="cat-tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as 'disciplina' | 'colecao')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="disciplina">Disciplina</option>
                <option value="colecao">Coleção</option>
              </select>
            </div>

            <div>
              <label htmlFor="cat-serie" className="block text-xs font-semibold text-slate-300 mb-1">
                Série
              </label>
              <select
                id="cat-serie"
                value={serie}
                onChange={(e) => setSerie(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="">Geral</option>
                <option value="1">1º Ano</option>
                <option value="2">2º Ano</option>
                <option value="3">3º Ano</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cat-ordem" className="block text-xs font-semibold text-slate-300 mb-1">
              Ordem
            </label>
            <input
              id="cat-ordem"
              type="number"
              min={0}
              value={ordem}
              onChange={(e) => setOrdem(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors"
          >
            {saving ? 'Cadastrando...' : 'Cadastrar Categoria'}
          </button>
        </form>

        {/* Table */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Nome / Slug</th>
                  <th className="px-5 py-3">Tipo / Série</th>
                  <th className="px-5 py-3">Vínculos</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                      Carregando...
                    </td>
                  </tr>
                ) : (
                  categorias.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-white">{cat.nome}</p>
                        <p className="text-xs font-mono text-slate-500">{cat.slug}</p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs bg-sky-500/15 text-sky-300">
                          {cat.tipo}
                        </span>
                        {cat.serie && (
                          <span className="ml-1.5 px-2 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-300">
                            {cat.serie}º Ano
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-400">
                        {(cat.posts_count || 0) + (cat.attachments_count || 0)} itens
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                            title="Editar"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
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
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleUpdate}
            className="bg-slate-900 border border-slate-800 rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-white">Editar Categoria</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nome *</label>
              <input
                type="text"
                required
                value={editNome}
                onChange={(e) => setEditNome(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tipo</label>
                <select
                  value={editTipo}
                  onChange={(e) => setEditTipo(e.target.value as 'disciplina' | 'colecao')}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="disciplina">Disciplina</option>
                  <option value="colecao">Coleção</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Série</label>
                <select
                  value={editSerie}
                  onChange={(e) => setEditSerie(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="">Geral</option>
                  <option value="1">1º Ano</option>
                  <option value="2">2º Ano</option>
                  <option value="3">3º Ano</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ordem</label>
              <input
                type="number"
                min={0}
                value={editOrdem}
                onChange={(e) => setEditOrdem(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-sm">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm">
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
