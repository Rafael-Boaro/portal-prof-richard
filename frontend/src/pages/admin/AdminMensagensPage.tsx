import React, { useCallback, useEffect, useState } from 'react';
import { MessageDetailModal } from '../../components/admin/MessageDetailModal';
import { MessagesTable } from '../../components/admin/MessagesTable';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type { ContactMessageItem, PaginatedResult } from '../../types/portal';

export const AdminMensagensPage: React.FC = () => {
  const { notify } = useToast();
  const [pagination, setPagination] = useState<PaginatedResult<ContactMessageItem>>({
    items: [],
    total: 0,
    page: 1,
    perPage: 20,
    totalPages: 1,
  });
  const [unread, setUnread] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'todas' | 'nao_lidas' | 'lidas'>('todas');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ContactMessageItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.mensagens(page);
      setPagination(res.pagination);
      setUnread(res.unread);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao carregar mensagens.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleRead = async (msg: ContactMessageItem, targetState?: boolean) => {
    const nextRead = targetState ?? !msg.lida;
    try {
      await adminApi.toggleMensagemRead(msg.id, nextRead);
      setPagination((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === msg.id ? { ...item, lida: nextRead } : item)),
      }));
      setSelected((prev) => (prev && prev.id === msg.id ? { ...prev, lida: nextRead } : prev));
      setUnread((prev) => Math.max(0, prev + (nextRead ? -1 : 1)));
      if (targetState === undefined) {
        notify(nextRead ? 'Mensagem marcada como lida.' : 'Mensagem marcada como não lida.');
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao atualizar status.', 'error');
    }
  };

  const handleOpen = (msg: ContactMessageItem) => {
    setSelected(msg);
    if (!msg.lida) {
      void handleToggleRead(msg, true);
    }
  };

  const handleDelete = async (msg: ContactMessageItem) => {
    if (!window.confirm(`Deseja excluir a mensagem de "${msg.nome}"?`)) return;
    try {
      const res = await adminApi.deleteMensagem(msg.id);
      notify(res.message);
      if (selected?.id === msg.id) setSelected(null);
      loadData();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao excluir mensagem.', 'error');
    }
  };

  const visibleItems = pagination.items.filter((item) => {
    if (filter === 'nao_lidas') return !item.lida;
    if (filter === 'lidas') return item.lida;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            Mensagens de Contato
            {unread > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-500/20 text-amber-300">
                {unread} {unread === 1 ? 'nova' : 'novas'}
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Contatos enviados por alunos, professores e responsáveis no portal público
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1 self-start">
          {([
            { id: 'todas', label: 'Todas' },
            { id: 'nao_lidas', label: 'Não lidas' },
            { id: 'lidas', label: 'Lidas' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === tab.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <MessagesTable
          items={visibleItems}
          loading={loading}
          onOpen={handleOpen}
          onToggleRead={(msg) => handleToggleRead(msg)}
          onDelete={handleDelete}
        />

        {pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Página {pagination.page} de {pagination.totalPages} ({pagination.total} mensagens)</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white">Anterior</button>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white">Próxima</button>
            </div>
          </div>
        )}
      </div>

      <MessageDetailModal
        message={selected}
        onClose={() => setSelected(null)}
        onToggleRead={(msg) => handleToggleRead(msg)}
        onDelete={handleDelete}
      />
    </div>
  );
};
