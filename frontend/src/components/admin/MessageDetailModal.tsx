import React from 'react';
import { CheckCheck, Mail, Trash2 } from 'lucide-react';
import type { ContactMessageItem } from '../../types/portal';
import { AdminModalShell } from './AdminModalShell';

interface MessageDetailModalProps {
  message: ContactMessageItem | null;
  onClose: () => void;
  onToggleRead: (msg: ContactMessageItem) => void;
  onDelete: (msg: ContactMessageItem) => void;
}

const TIPO_LABELS: Record<ContactMessageItem['tipo'], string> = {
  aluno: 'Aluno(a)',
  professor: 'Professor(a)',
  responsavel: 'Responsável',
  visitante: 'Visitante',
};

export const MessageDetailModal: React.FC<MessageDetailModalProps> = ({
  message,
  onClose,
  onToggleRead,
  onDelete,
}) => {
  if (!message) return null;

  const formattedDate = new Date(message.created_at.replace(' ', 'T')).toLocaleString('pt-BR');
  const mailHref = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.assunto}`)}`;

  return (
    <AdminModalShell
      open={Boolean(message)}
      onClose={onClose}
      titleId="msg-modal-title"
      title={message.assunto}
      maxWidthClass="max-w-2xl"
      headerBadge={
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300">
            {TIPO_LABELS[message.tipo] || 'Visitante'}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              message.lida ? 'bg-slate-800 text-slate-400' : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {message.lida ? 'Lida' : 'Nova'}
          </span>
        </div>
      }
    >
      <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl p-4">
        <div>
          <span className="text-slate-500 block">Remetente</span>
          <span className="text-white font-semibold">{message.nome}</span>
        </div>
        <div>
          <span className="text-slate-500 block">E-mail</span>
          <a href={mailHref} className="text-sky-400 hover:underline break-all">
            {message.email}
          </a>
        </div>
        <div>
          <span className="text-slate-500 block">Recebida em</span>
          <span className="font-mono text-slate-300">{formattedDate}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Endereço IP</span>
          <span className="font-mono text-slate-300">{message.ip}</span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
        {message.mensagem}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onToggleRead(message)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-sky-400" />
            {message.lida ? 'Marcar como não lida' : 'Marcar como lida'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(message)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-semibold text-red-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Excluir
          </button>
        </div>

        <a
          href={mailHref}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
        >
          <Mail className="w-4 h-4" />
          Responder por E-mail
        </a>
      </div>
    </AdminModalShell>
  );
};
