import React from 'react';
import { KeyRound, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import type { AdminUser } from '../../types/portal';

interface AdminsTableProps {
  admins: AdminUser[];
  currentId: number;
  loading: boolean;
  onChangePassword: (admin: AdminUser) => void;
  onToggleActive: (admin: AdminUser) => void;
}

export function isAdminActive(ativo: number | boolean | undefined): boolean {
  return ativo === true || Number(ativo) === 1;
}

export const AdminsTable: React.FC<AdminsTableProps> = ({
  admins,
  currentId,
  loading,
  onChangePassword,
  onToggleActive,
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-5 py-3">Nome</th>
            <th className="px-5 py-3">E-mail</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3">Cadastro</th>
            <th className="px-5 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                Carregando administradores...
              </td>
            </tr>
          ) : admins.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                Nenhum administrador encontrado.
              </td>
            </tr>
          ) : (
            admins.map((item) => {
              const isSelf = Number(item.id) === Number(currentId);
              const active = isAdminActive(item.ativo);
              return (
                <tr key={item.id} className="hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{item.nome}</span>
                      {isSelf && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-300">
                          <ShieldCheck className="w-3 h-3" />
                          Você
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-300 font-mono text-xs">{item.email}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        active ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-mono text-slate-400 whitespace-nowrap">
                    {item.created_at
                      ? new Date(item.created_at.replace(' ', 'T')).toLocaleDateString('pt-BR')
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangePassword(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-300"
                        title="Alterar senha"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Senha
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onToggleActive(item)}
                        title={
                          isSelf
                            ? 'Não é possível desativar a conta em uso'
                            : active
                              ? 'Desativar acesso'
                              : 'Reativar acesso'
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-red-500/15 hover:bg-red-500/25 text-red-300'
                            : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
                        }`}
                      >
                        {active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        {active ? 'Desativar' : 'Ativar'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
