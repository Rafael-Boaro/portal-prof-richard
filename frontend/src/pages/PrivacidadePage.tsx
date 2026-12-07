import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Cookie, EyeOff, Lock, ShieldCheck } from 'lucide-react';

export const PrivacidadePage: React.FC = () => {
  return (
    <>
      <section className="bg-brand-navy dark:bg-brand-ink text-brand-paper border-b border-brand-gold/30 py-10 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-goldBright">
            <ShieldCheck className="w-3.5 h-3.5" />
            Transparência &amp; Privacidade
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-2 text-brand-paper">
            Privacidade no Portal Prof. Richard
          </h1>
          <p className="text-brand-blueMuted mt-2.5 text-sm sm:text-base max-w-2xl">
            Explicação direta sobre como este portal mede visitas e protege quem acessa os materiais gratuitos e a vitrine de livros.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                icon: Cookie,
                title: 'Sem cookies de rastreamento',
                desc: 'Não instalamos cookies de publicidade, pixels de terceiros nem perfis comportamentais no seu navegador.',
              },
              {
                icon: EyeOff,
                title: 'Sem identificar pessoas',
                desc: 'Não armazenamos endereço IP em texto puro nas estatísticas. Contamos apenas números agregados.',
              },
              {
                icon: Lock,
                title: 'Acesso 100% livre',
                desc: 'Você não precisa criar conta nem informar dados pessoais para ler, pesquisar ou baixar qualquer PDF.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5"
                >
                  <Icon className="w-5 h-5 text-brand-goldDeep dark:text-brand-goldBright mb-2.5" />
                  <h2 className="font-serif font-bold text-base text-brand-navy dark:text-brand-paper">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#4C5667] dark:text-[#C5D1E0] mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <article className="rounded-2xl bg-brand-ivory dark:bg-brand-slate border border-brand-border dark:border-[#2C4568] p-5 sm:p-8 space-y-5 text-sm text-[#364152] dark:text-[#D5DEE9] leading-relaxed break-words">
            <div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-2">
                1. Medição anônima de visitas e livros
              </h2>
              <p>
                Para saber quais materiais ajudam mais os estudantes e quais livros despertam mais interesse, medimos visitas às páginas, aberturas da vitrine de livros e cliques nos botões das lojas parceiras (como Amazon Brasil).
              </p>
              <p className="mt-2">
                Essa contagem funciona de forma <strong>anônima e sem cookies</strong>: no servidor, geramos um código criptográfico diário temporário (HMAC-SHA256) que muda automaticamente à meia-noite. Com isso, conseguimos distinguir acessos repetidos no mesmo dia sem identificar você e sem acompanhar sua navegação em dias diferentes.
              </p>
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-2">
                2. O que fica guardado e por quanto tempo
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Agregados diários:</strong> totais por dia (quantidade de visitas, páginas mais acessadas, tipo de dispositivo — celular, tablet ou desktop —, origem geral da visita e contagem por livro). Esses totais não contêm dados pessoais.
                </li>
                <li>
                  <strong>Registros técnicos temporários:</strong> códigos anônimos diários usados para evitar contagem duplicada e spam são excluídos automaticamente após no máximo <strong>14 meses</strong>.
                </li>
                <li>
                  <strong>Preferências locais no seu aparelho:</strong> a escolha entre tema claro/escuro e a marcação de PDFs estudados ficam salvas apenas no seu próprio navegador (<code>localStorage</code>) e não são enviadas para o servidor.
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-2">
                3. Formulário de contato e links externos
              </h2>
              <p>
                Caso você envie uma mensagem pela página de{' '}
                <Link to="/contato" className="text-brand-royal dark:text-brand-goldBright underline font-medium">
                  Contato
                </Link>
                , seu nome, e-mail e mensagem são usados exclusivamente para que o Prof. Richard possa responder à sua dúvida. Ao clicar em links externos (lojas de livros, YouTube ou cursos gratuitos), você passa a navegar em sites de terceiros, que possuem políticas próprias.
              </p>
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-brand-navy dark:text-brand-paper mb-2">
                4. Dúvidas ou solicitações
              </h2>
              <p>
                Para esclarecimentos sobre privacidade ou para solicitar a remoção de uma mensagem enviada pelo formulário de contato, escreva para{' '}
                <a
                  href="mailto:didaticamaxima@gmail.com"
                  className="text-brand-royal dark:text-brand-goldBright underline font-medium break-all"
                >
                  didaticamaxima@gmail.com
                </a>
                .
              </p>
            </div>
          </article>

          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-royal dark:text-brand-goldBright hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para a página inicial
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};
