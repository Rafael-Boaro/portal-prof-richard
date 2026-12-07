import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { ApiError, adminApi } from '../../services/api';
import { AdminModalShell } from './AdminModalShell';

interface AdminCreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export const AdminCreateModal: React.FC<AdminCreateModalProps> = ({ open, onClose, onCreated }) => {
  const { notify } = useToast();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaConfirm, setSenhaConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setNome('');
    setEmail('');
    setSenha('');
    setSenhaConfirm('');
    setErrors({});
    setShowPass(false);
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const res = await adminApi.createAdmin({ nome, email, senha, senha_confirm: senhaConfirm });
      notify(res.message);
      onCreated();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setErrors(err.errors);
        notify(err.message, 'error');
      } else {
        notify('Erro ao cadastrar administrador.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModalShell
      open={open}
      onClose={onClose}
      titleId="create-admin-title"
      title={
        <>
          <UserPlus className="w-5 h-5 text-sky-400" />
          Novo Administrador
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="adm-nome" className="block text-xs font-semibold text-slate-300 mb-1">Nome *</label>
          <input
            id="adm-nome"
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          {errors.nome && <p className="text-xs text-red-400 mt-1">{errors.nome}</p>}
        </div>

        <div>
          <label htmlFor="adm-email" className="block text-xs font-semibold text-slate-300 mb-1">E-mail *</label>
          <input
            id="adm-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="adm-senha" className="block text-xs font-semibold text-slate-300 mb-1">
            Senha (mín. 12 caracteres) *
          </label>
          <div className="relative">
            <input
              id="adm-senha"
              type={showPass ? 'text' : 'password'}
              required
              minLength={12}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full pl-3 pr-10 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-400"
              aria-label="Mostrar ou ocultar senha"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Use maiúsculas, minúsculas e números.</p>
          {errors.senha && <p className="text-xs text-red-400 mt-1">{errors.senha}</p>}
        </div>

        <div>
          <label htmlFor="adm-confirm" className="block text-xs font-semibold text-slate-300 mb-1">Confirmar Senha *</label>
          <input
            id="adm-confirm"
            type={showPass ? 'text' : 'password'}
            required
            minLength={12}
            value={senhaConfirm}
            onChange={(e) => setSenhaConfirm(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          {errors.senha_confirm && <p className="text-xs text-red-400 mt-1">{errors.senha_confirm}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-800 text-sm text-slate-200">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm"
          >
            {submitting ? 'Salvando...' : 'Cadastrar'}
          </button>
        </div>
      </form>
    </AdminModalShell>
  );
};
