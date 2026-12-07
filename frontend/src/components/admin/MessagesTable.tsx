import React from 'react';
import { CheckCheck, Eye, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { ContactMessageItem } from '../../types/portal';

interface MessagesTableProps {
  items: ContactMessageItem[];
  loading: boolean;
  onOpen: (msg: ContactMessageItem) => void;
  onToggleRead: (msg: ContactMessageItem) => void;
  onDelete: (msg: ContactMessageItem) => void;
}

export const MessagesTable: React.FC<MessagesTableProps> = ({
  items,
  loading,
  onOpen,
  onToggleRead,
  onDelete,
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
          <tr>
            <th className="px-5 py-3">Remetente</th>
            <th className="px-5 py-3">Assunto &amp; Mensagem</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3">Recebida em</th>
            <th className="px-5 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {loading ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                Carregando mensagens...
              </td>
            </tr>
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                Nenhuma mensagem encontrada.
              </td>
            </tr>
          ) : (
            items.map((msg) => (
              <tr key={msg.id} className={`hover:bg-slate-800/40 ${!msg.lida ? 'bg-sky-500/5' : ''}`}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-white">{msg.nome}</p>
                  <p className="text-xs text-slate-400">{msg.email}</p>
                </td>
                <td className="px-5 py-3.5 max-w-md">
                  <button type="button" onClick={() => onOpen(msg)} className="text-left group">
                    <p className="font-medium text-slate-100 group-hover:text-sky-300 transition-colors">
                      {msg.assunto}
                    </p>
                    <p className="text-xs text-slate-400 line-clamp-1">{msg.mensagem}</p>
                  </button>
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      msg.lida ? 'bg-slate-800 text-slate-400' : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {msg.lida ? <MailOpen className="w-3 h-3" /> : <Mail className="w-3 h-3" />}
                    {msg.lida ? 'Lida' : 'Nova'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-xs font-mono text-slate-400 whitespace-nowrap">
                  {new Date(msg.created_at.replace(' ', 'T')).toLocaleString('pt-BR')}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpen(msg)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      title="Ler mensagem"
                      aria-label={`Ler mensagem de ${msg.nome}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleRead(msg)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300"
                      title={msg.lida ? 'Marcar como não lida' : 'Marcar como lida'}
                      aria-label={msg.lida ? 'Marcar como não lida' : 'Marcar como lida'}
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(msg)}
                      className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300"
                      title="Excluir"
                      aria-label={`Excluir mensagem de ${msg.nome}`}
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
  );
};
