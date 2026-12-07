import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { AdminCreateModal } from '../../components/admin/AdminCreateModal';
import { AdminPasswordModal } from '../../components/admin/AdminPasswordModal';
import { AdminsTable, isAdminActive } from '../../components/admin/AdminsTable';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import type { AdminUser } from '../../types/portal';

export const AdminAdminsPage: React.FC = () => {
  const { notify } = useToast();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [currentId, setCurrentId] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<AdminUser | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.admins();
      setAdmins(res.admins);
      setCurrentId(res.currentId);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao carregar administradores.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleActive = async (item: AdminUser) => {
    if (Number(item.id) === Number(currentId)) return;
    const active = isAdminActive(item.ativo);
    const actionLabel = active ? 'desativar' : 'reativar';
    if (!window.confirm(`Deseja ${actionLabel} o acesso de "${item.nome}"?`)) return;

    try {
      const res = await adminApi.toggleAdminActive(item.id);
      notify(res.message);
      setAdmins((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, ativo: res.ativo ? 1 : 0 } : a))
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Erro ao alterar status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Administradores</h1>
          <p className="text-sm text-slate-400 mt-1">
            Contas autorizadas a gerenciar publicações, PDFs e mensagens do portal
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm self-start transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Novo Administrador
        </button>
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
        <AdminsTable
          admins={admins}
          currentId={currentId}
          loading={loading}
          onChangePassword={setPasswordTarget}
          onToggleActive={handleToggleActive}
        />
      </div>

      <AdminCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={loadData} />
      <AdminPasswordModal target={passwordTarget} onClose={() => setPasswordTarget(null)} />
    </div>
  );
};
