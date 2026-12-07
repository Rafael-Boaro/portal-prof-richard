# VERSOES.md — Versão SEM BOT e Versão COM BOT

Este repositório mantém **duas versões íntegras e testadas** do Portal Prof. Richard:

| Versão | Tag Git | Branch | Pacote de Deploy | O que inclui |
|---|---|---|---|---|
| **SEM BOT** | `v-sem-bot` | `versao-sem-bot` | `releases/portal-richard_SEM-BOT_AAAA-MM-DD.zip` | Portal completo (vitrine de livros, Ensino Médio/PDFs, Matemágicas, Busca, Analytics LGPD, SEO técnico e Painel Admin) **sem nenhum código, rota ou interface do Assistente**. |
| **COM BOT** | `v-com-bot` | `feature/bot` (mesclável na `main`) | `releases/portal-richard_COM-BOT_AAAA-MM-DD.zip` | Tudo da versão SEM BOT + **Assistente do Prof. Richard** (motor baseado em regras em PHP, migração `018`, widget React lazy-loaded acessível e menu "Assistente" no painel admin). |

---

## 1. Como alternar rápido (sem trocar arquivos no servidor)

Na versão **COM BOT**, existem dois níveis de desligamento instantâneo:

### Opção A — Pelo painel administrativo (desliga o widget público)
1. Acesse `/{ADMIN_PATH}/assistente`.
2. Desmarque **"Assistente ativo no portal público"** e salve.
3. Efeito imediato: `GET /api/public/bootstrap` retorna `assistente.ativo = false`, o widget não é montado, nenhum JS do assistente é baixado pelo navegador do visitante e `POST /api/public/assistente` responde `404`.

### Opção B — Via `.env` (desliga tudo, inclusive menu e rotas do admin)
1. Edite o arquivo `.env` no servidor e altere:
   ```env
   BOT_ENABLED=false
   ```
2. Efeito imediato:
   - Todos os endpoints `/api/public/assistente/*` e `/api/{ADMIN_PATH}/assistente/*` respondem `404`.
   - O item **"Assistente"** desaparece do menu lateral do painel admin.
   - O portal público se comporta de forma idêntica à versão **SEM BOT** (sem requisições nem download de JS do bot).

---

## 2. Como voltar de verdade para a versão SEM BOT

Se você quiser remover fisicamente o código do Assistente em produção:

1. Faça o deploy do pacote `releases/portal-richard_SEM-BOT_AAAA-MM-DD.zip` no servidor (preservando o seu `.env`, `storage/pdfs/` e `public/uploads/`).
2. **Banco de dados:** a migração `018_create_bot_tables.sql` é **100% aditiva**. A versão SEM BOT funciona perfeitamente mesmo que as tabelas `bot_conhecimento` e `bot_logs` continuem existindo no banco.
3. *(Opcional)* Se desejar remover também as tabelas e chaves de configuração do bot no MySQL/MariaDB, execute o rollback documentado no topo da migração `018`:
   ```sql
   DROP TABLE IF EXISTS bot_logs;
   DROP TABLE IF EXISTS bot_conhecimento;
   DELETE FROM settings WHERE chave IN ('bot_ativo', 'bot_nome', 'bot_saudacao', 'bot_limiar');
   ```

---

## 3. Como gerar os dois ZIPs de deploy

Na raiz do projeto `portal-richard-react`, execute:

```bash
bash bin/empacotar-versoes.sh
```

O script:
- Exporta diretamente das tags Git `v-sem-bot` e `v-com-bot` (garantindo que cada zip leve o build `public/` exato daquela versão).
- Exclui automaticamente `.env`, `.git`, `frontend/node_modules`, `vendor`, `storage/pdfs`, `public/uploads`, `releases/` e dumps `.sql` avulsos.
- Inclui `database/migrations/`, `docs/`, `public/` (build pronto para Hostinger) e `.env.example` atualizado.
- Salva os pacotes em `releases/` (pasta listada no `.gitignore`).
