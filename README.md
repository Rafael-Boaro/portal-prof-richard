# Portal Prof. Richard

Portal educativo em produção para divulgação de livros autorais, distribuição gratuita de listas de exercícios e materiais teóricos em PDF, curiosidades matemáticas e gestão editorial com analytics em conformidade com a LGPD.

**Site em produção:** https://profrichard.com.br/

## Visão geral e problema resolvido

O portal já estava em produção anteriormente como evolução de um projeto desenvolvido na Etec Prof. Rodolpho José Del Guerra. Esta versão foi reestruturada de ponta a ponta conforme as preferências do Prof. Me. Richard para entregar uma interface mais limpa e atual, melhor organização de conteúdo, SEO técnico, segurança reforçada e autonomia editorial completa.

Na prática, o sistema resolve três dores centrais do dia a dia do professor:

1. **Disponibilidade contínua dos materiais didáticos:** antes da centralização, listas de exercícios e materiais teóricos precisavam ser reenviados manualmente por WhatsApp, e-mail ou links dispersos. Com o portal, todo o acervo do Ensino Médio (1º, 2º e 3º ano) fica organizado por série e disciplina em um único endereço público e gratuito, acessível a qualquer hora sem exigir cadastro.
2. **Divulgação estruturada dos livros autorais e conteúdos:** os livros do professor ganharam uma vitrine própria com filtros por tema, descrição completa, capa otimizada, vídeo de apresentação, links diretos para as lojas oficiais e metadados de SEO (Open Graph, JSON-LD e sitemap dinâmico) para ampliar a descoberta orgânica.
3. **Controle real de audiência e desempenho no painel administrativo:** o professor acompanha em um único dashboard (com recortes de Hoje, 7, 30 e 90 dias):
   - **Acessos e audiência:** total de visitantes únicos, visualizações de página (pageviews), variação percentual em relação ao período anterior, páginas mais acessadas, origens de tráfego e dispositivos (mobile, desktop e tablet).
   - **Desempenho individual dos livros:** quantas pessoas clicaram para abrir e ler a descrição de cada livro (`aberturas`), quantas clicaram no link da loja que vende o livro (`cliques em lojas`) e a **taxa de conversão** (`cliques / aberturas`) calculada automaticamente por obra e por loja.
   - **Gráfico de evolução diária e funil:** gráfico temporal diário com os números consolidados do período, funil de interesse (`Visitantes -> Viram livro -> Clicaram na loja`) e exportação em CSV, tudo sem cookies de rastreamento nem armazenamento de IP puro (LGPD).

O sistema opera em hospedagem compartilhada (PHP 8.2+ e MySQL/MariaDB), combinando uma API REST em PHP puro com arquitetura em camadas e uma SPA em React + TypeScript + Tailwind CSS.

## Funcionalidades

- **Vitrine de livros autorais:** catálogo organizado por tags temáticas (`/livros`, `/livros/tema/:slug`, `/livros/:slug`), múltiplos links de compra por obra, vídeo de apresentação e metadados estruturados (Schema.org).
- **Acervo do Ensino Médio:** listas de exercícios e materiais teóricos em PDF organizados por série (1º, 2º e 3º ano) e disciplina, servidos por rota autenticada contra path traversal fora da pasta pública (`/download/:tipo/:id`).
- **Matemágicas e busca unificada:** seção de curiosidades matemáticas e busca textual sobre livros, materiais e curiosidades.
- **Assistente baseado em regras (PHP):** motor próprio de normalização textual, classificação de intenção e busca em catálogo/FAQ, com limiar configurável, registro anonimizado de perguntas sem resposta e chave liga/desliga via painel ou variável `BOT_ENABLED`.
- **Analytics anônimo (LGPD):** coleta sem cookies e sem armazenamento de IP puro (hash diário HMAC-SHA256), deduplicação de visualizações, funil de interesse em livros, rastreamento de cliques em lojas e exportação CSV no painel administrativo.
- **SEO técnico dinâmico:** renderização de meta tags Open Graph, canonical, JSON-LD, `/sitemap.xml`, `/robots.txt` e redirecionamentos 301 automáticos ao alterar slugs (além de redirects 301 das URLs da versão anterior).
- **Painel administrativo discreto:** acesso por rota configurável (`ADMIN_PATH`), autenticação com Argon2id/bcrypt, proteção CSRF, rate limiting de login, trilha de auditoria (`audit_log`) e CRUD completo de posts, categorias, anexos PDF, mensagens de contato, administradores, SEO e assistente.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | PHP 8.2+, Composer (PSR-4), PDO, `vlucas/phpdotenv` |
| Frontend | React 18, TypeScript 5.7, Vite 6, Tailwind CSS 3, React Router 6 |
| Banco de dados | MySQL / MariaDB 10.11+ (18 migrações SQL versionadas) |
| Servidor web | Apache / LiteSpeed (`.htaccess` com rewrite, headers de segurança e cache) |
| Ambiente local | Docker e Docker Compose |

## Estrutura do projeto

```text
.
├── bin/                 # Scripts CLI (criação de admin, limpeza de analytics, testes do assistente)
├── config/              # Carregamento do .env, constantes de caminho e sessão
├── database/
│   ├── migrations/      # Migrações SQL 001 a 018 (esquema, SEO, analytics e assistente)
│   ├── backup.sh        # Backup automatizado com mysqldump
│   ├── run_migrations.sh
│   └── seed_completo.sql
├── docs/                # Documentação de arquitetura, SEO, versões e testes do assistente
├── frontend/            # SPA React + TypeScript + Vite + Tailwind CSS
├── public/              # Raiz pública (front-controller index.php, .htaccess, assets)
├── src/
│   ├── Controllers/     # Controladores REST (público e admin), downloads e SEO
│   ├── Core/            # Database, Request, Response, Router, Session
│   ├── Middleware/      # AuthMiddleware e CsrfMiddleware
│   ├── Models/          # Modelos de domínio
│   ├── Repositories/    # Camada de acesso a dados (PDO com prepared statements)
│   └── Services/        # Auth, CSRF, HTML Sanitizer, Rate Limit, SEO, Upload e BotEngine
└── storage/             # PDFs protegidos, logs e cache (fora do acesso HTTP direto)
```

## Instalação e Execução

### Ubuntu / Linux Mint (Bash)

```bash
git clone https://github.com/Rafael-Boaro/portal-prof-richard.git
cd portal-prof-richard

cp .env.example .env
# Edite .env com as credenciais locais do banco e uma chave APP_SECRET aleatória

# 1. Suba o banco MariaDB e o backend PHP na porta 8000 (via Docker)
docker compose up -d --build

# 2. Instale as dependências PHP (otimizado)
docker run --rm -v "$(pwd):/app" -w /app composer:2 composer install --optimize-autoloader

# 3. Importe o seed inicial, aplique as migrações restantes e crie o administrador
docker exec -i portal-db mariadb -uroot -prootpassword portal_richard < database/seed_completo.sql
bash database/run_migrations.sh
docker exec -it portal-web php bin/criar-admin.php

# 4. Instale e execute o frontend em desenvolvimento (porta 5173 com proxy para :8000)
cd frontend
npm ci
npm run dev
```

Para gerar o build de produção do frontend (compilado em `public/index.html` e `public/app-assets/`):

```bash
cd frontend
npm run build
```

### Windows (PowerShell)

```powershell
git clone https://github.com/Rafael-Boaro/portal-prof-richard.git
cd portal-prof-richard

Copy-Item .env.example .env
# Edite .env com as credenciais locais do banco e uma chave APP_SECRET aleatória

# 1. Suba o banco MariaDB e o backend PHP na porta 8000 (Docker Desktop)
docker compose up -d --build

# 2. Instale as dependências PHP
docker run --rm -v "${PWD}:/app" -w /app composer:2 composer install --optimize-autoloader

# 3. Importe o seed inicial, aplique as migrações 016 a 018 e crie o administrador
Get-Content database/seed_completo.sql -Raw | docker exec -i portal-db mariadb -uroot -prootpassword portal_richard
foreach ($m in '016_create_analytics_tables.sql','017_seo_metadata_and_redirects.sql','018_create_bot_tables.sql') {
  Get-Content "database/migrations/$m" -Raw | docker exec -i portal-db mariadb -uroot -prootpassword portal_richard
}
docker exec -it portal-web php bin/criar-admin.php

# 4. Instale e execute o frontend em desenvolvimento (porta 5173)
Set-Location frontend
npm ci
npm run dev
```

Para compilar o frontend para produção no Windows:

```powershell
Set-Location frontend
npm run build
```

## Configuração

Copie `.env.example` para `.env` e ajuste as variáveis principais:

| Variável | Descrição |
|---|---|
| `APP_URL` | URL canônica do portal (em produção: `https://profrichard.com.br`) |
| `APP_ENV` / `APP_DEBUG` | Ambiente (`development` ou `production`) e exibição de erros (`false` em produção) |
| `APP_SECRET` | Chave secreta usada nos hashes rotativos de analytics e assinatura interna |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Conexão MySQL/MariaDB |
| `ADMIN_PATH` | Slug discreto de acesso ao painel administrativo (evitar `admin`, `login` ou `painel`) |
| `BOT_ENABLED` | Liga (`true`) ou desliga completamente (`false`) o assistente público e administrativo |

## Decisões técnicas

- **PHP 8.2+ sem framework pesado + SPA React/TypeScript:** escolhido para manter compatibilidade total com hospedagem compartilhada sem acesso SSH ou runtime Node.js persistente, entregando interface moderna no cliente e backend leve no servidor.
- **Núcleo fora da raiz pública em produção:** no deploy em hospedagem compartilhada, o núcleo (`config/`, `src/`, `vendor/`, `storage/`, `.env`) fica em diretório irmão acima de `public_html/`, reduzindo a superfície de exposição caso o servidor web falhe ao interpretar regras de bloqueio.
- **Analytics agregado com privacidade por padrão:** em vez de depender de scripts de terceiros ou cookies de rastreamento, as métricas diárias (`analytics_daily_*`) e cliques em lojas (`cliques_compra`) são consolidadas no próprio banco com hashes diários irreversíveis, mantendo consultas rápidas no dashboard e aderência à LGPD.
- **Assistente determinístico em PHP:** implementado com normalização de texto, classificação de intenção e busca sobre catálogo/FAQ já existentes no banco, garantindo resposta previsível, custo zero de API externa e controle editorial pelo professor.

## Licença

Distribuído sob a licença MIT. Consulte [LICENSE](LICENSE) para mais informações.
