import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send, Sparkles } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { ApiError, portalApi } from '../services/api';

export const ContatoPage: React.FC = () => {
  const { notify } = useToast();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [tipo, setTipo] = useState<'aluno' | 'professor' | 'responsavel' | 'visitante'>('aluno');
  const [assunto, setAssunto] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const localErrors: Record<string, string> = {};
    if (nome.trim().length < 2) localErrors.nome = 'Informe seu nome completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) localErrors.email = 'Informe um e-mail válido.';
    if (mensagem.trim().length < 5) localErrors.mensagem = 'Escreva sua mensagem com pelo menos 5 caracteres.';

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await portalApi.sendContato({
        nome: nome.trim(),
        email: email.trim(),
        tipo,
        assunto: assunto.trim() || 'Contato pelo Portal',
        mensagem: mensagem.trim(),
      });
      setSentSuccess(true);
      notify(res.message || 'Mensagem enviada com sucesso!');
      setNome('');
      setEmail('');
      setAssunto('');
      setMensagem('');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors) setErrors(err.errors);
        notify(err.message, 'error');
      } else {
        notify('Não foi possível enviar no momento. Verifique se o servidor PHP está ativo.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            <Mail className="w-3.5 h-3.5" />
            Canal Direto
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold mt-2 text-brand-paper">
            Fale com o Professor
          </h1>
          <p className="text-brand-blueMuted mt-3 max-w-2xl text-sm sm:text-base">
            Tem alguma dúvida sobre uma lista de exercícios, sugestão de material ou convite
            pedagógico? Envie sua mensagem diretamente por aqui.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[0.85fr,1.15fr] gap-8 items-start">
          <aside className="rounded-2xl bg-brand-navy dark:bg-brand-slate text-brand-paper p-5 sm:p-7 space-y-6 shadow-editorial border border-brand-gold/30 min-w-0">
            <div>
              <h2 className="font-serif text-2xl font-bold">Informações do Portal</h2>
              <p className="text-sm text-brand-blueMuted mt-2 leading-relaxed">
                As mensagens são encaminhadas para o Professor Richard e também registradas com
                segurança no painel pedagógico.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-brand-goldBright shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-brand-paper">E-mail direto</p>
                  <a href="mailto:didaticamaxima@gmail.com" className="text-brand-goldBright hover:underline break-all">
                    didaticamaxima@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-brand-goldBright shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-brand-paper">Instituições</p>
                  <p className="text-brand-blueMuted">Etec Prof. Rodolpho José Del Guerra (CPS)</p>
                  <p className="text-[#9DB3CF] text-xs mt-0.5">Universidade Paulista (UNIP)</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-brand-goldBright shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-brand-paper">Dica para estudantes</p>
                  <p className="text-brand-blueMuted text-xs leading-relaxed mt-0.5">
                    Ao perguntar sobre um exercício, informe o nome do PDF e o número da questão
                    para agilizar a resposta!
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <div className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-8 shadow-sm min-w-0">
            {sentSuccess && (
              <div
                role="alert"
                className="mb-6 rounded-xl bg-brand-sageSoft dark:bg-brand-ink border border-brand-teal/40 p-4 flex items-start gap-3 text-brand-teal dark:text-[#8EC9B1]"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold">Mensagem enviada com sucesso!</p>
                  <p className="mt-0.5 opacity-90">
                    Obrigado pelo contato. O Prof. Richard responderá em breve pelo seu e-mail.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-nome" className="block text-xs font-bold uppercase tracking-wider text-[#4C5667] dark:text-brand-blueMuted mb-1.5">
                    Seu nome *
                  </label>
                  <input
                    id="c-nome"
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Maria Eduarda"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                  />
                  {errors.nome && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.nome}</p>}
                </div>

                <div>
                  <label htmlFor="c-email" className="block text-xs font-bold uppercase tracking-wider text-[#4C5667] dark:text-brand-blueMuted mb-1.5">
                    Seu e-mail *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@dominio.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                  />
                  {errors.email && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-tipo" className="block text-xs font-bold uppercase tracking-wider text-[#4C5667] dark:text-brand-blueMuted mb-1.5">
                    Você é
                  </label>
                  <select
                    id="c-tipo"
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as typeof tipo)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                  >
                    <option value="aluno">Aluno(a)</option>
                    <option value="professor">Professor(a)</option>
                    <option value="responsavel">Pai / mãe / responsável</option>
                    <option value="visitante">Visitante</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="c-assunto" className="block text-xs font-bold uppercase tracking-wider text-[#4C5667] dark:text-brand-blueMuted mb-1.5">
                    Assunto
                  </label>
                  <input
                    id="c-assunto"
                    type="text"
                    value={assunto}
                    onChange={(e) => setAssunto(e.target.value)}
                    placeholder="Ex: Dúvida na lista de Cinemática"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="c-mensagem" className="block text-xs font-bold uppercase tracking-wider text-[#4C5667] dark:text-brand-blueMuted mb-1.5">
                  Mensagem *
                </label>
                <textarea
                  id="c-mensagem"
                  rows={5}
                  required
                  value={mensagem}
                  onChange={(e) => setMensagem(e.target.value)}
                  placeholder="Escreva sua mensagem com detalhes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border dark:border-[#2C4568] bg-brand-paper dark:bg-brand-ink text-base sm:text-sm text-brand-navy dark:text-brand-paper focus:outline-none focus:border-brand-royal resize-y"
                />
                {errors.mensagem && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.mensagem}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-gold hover:bg-brand-goldBright disabled:opacity-60 text-brand-navy font-bold text-sm transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Enviando...' : 'Enviar Mensagem'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
};
