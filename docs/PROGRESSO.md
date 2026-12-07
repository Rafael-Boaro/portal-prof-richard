# PROGRESSO.md — Portal Prof. Richard (Livraria Autoral + Acervo Pedagógico)

> Documento de acompanhamento do projeto em `portal-richard-react` (PHP 8.3 + MySQL/MariaDB + React 18 / TypeScript / Tailwind). Use este guia para rodar localmente, auditar ou publicar na hospedagem compartilhada (Hostinger).

---

## Como rodar o projeto localmente

### 1. Com Docker (PHP 8.3 + MariaDB)
```bash
cd /home/rafa/Documentos/Richard/portal-richard-react
cp .env.example .env        # ajuste DB_*, APP_SECRET e ADMIN_PATH no .env (nunca comite o .env)
docker compose up -d --build
```

### 2. Frontend em desenvolvimento (Vite + HMR)
```bash
cd /home/rafa/Documentos/Richard/portal-richard-react/frontend
npm install
npm run dev                 # sobe em http://localhost:5173 com proxy /api, /download, /sitemap.xml e /robots.txt -> 127.0.0.1:8000
```

### 3. Gerar build de produção para hospedagem compartilhada (`public/`)
Como a hospedagem compartilhada (Hostinger) não possui Node.js em produção, gere o bundle localmente antes de publicar:
```bash
cd /home/rafa/Documentos/Richard/portal-richard-react/frontend
npm run build               # executa tsc -b && vite build -> gera public/index.html e chunks em public/app-assets/
```

## Como executar as migrações e seed

```bash
cd /home/rafa/Documentos/Richard/portal-richard-react

# Banco novo sem tabelas legadas:
mysql -h 127.0.0.1 -u root -p portal_richard < database/seed_completo.sql

# Atualização incremental com backup prévio (migrações 001–018):
bash database/backup.sh
bash database/run_migrations.sh
```

## Testes do Assistente e empacotamento de versões (SEM BOT / COM BOT)

```bash
cd /home/rafa/Documentos/Richard/portal-richard-react
php bin/testar-bot.php            # valida 57 perguntas reais em pt-BR, integridade do banco e LGPD
bash bin/empacotar-versoes.sh     # gera releases/portal-richard_SEM-BOT_*.zip e COM-BOT_*.zip
```

## Manutenção de retenção de analytics (LGPD — 14 meses)

```bash
cd /home/rafa/Documentos/Richard/portal-richard-react
php bin/limpar-analytics.php
```

## Como criar um administrador via CLI

```bash
cd /home/rafa/Documentos/Richard/portal-richard-react
php bin/criar-admin.php
```

---

## Estado Atual da Aplicação (Dez/2026)

| Módulo | Estado | Implementação / Evidências |
|---|---|---|
| **Banco & Migrações (`001`–`018`)** | Concluído | `posts` evoluído com `subtitulo`, `video_url`, `formato`, campos SEO e ficha técnica opcional (`013`, `017`), `cliques_compra` (`014`), remoção de `usuarios_profr`/`mensagens` (`015`), tabelas de analytics anônimo (`016`), `slug_redirects` 301 automático (`017`) e tabelas aditivas do Assistente `bot_conhecimento`/`bot_logs` (`018`). |
| **Assistente do Prof. Richard (Regras)** | Concluído | Motor 100% interno em `src/Services/Bot/` (sem IA externa, média ~1,4 ms, 98,2% de acerto em `bin/testar-bot.php`), fluxo guiado de recomendação de livros, guarda contra prompt injection/resolução de exercícios/preço inventado, `AssistenteWidget` lazy-loaded e acessível (4,67 kB gzip), painel `/{ADMIN_PATH}/assistente` (config, CRUD FAQ, simulador, sem resposta e métricas), feature flag `BOT_ENABLED` + duas versões preservadas (`v-sem-bot` e `v-com-bot`, [docs/VERSOES.md](VERSOES.md)). |
| **Analytics LGPD & Painel** | Concluído | Coleta sem cookies via `HMAC-SHA256(ip+ua+dia, APP_SECRET)` (`POST /api/public/visita` e `/eventos-livro`), exclusão de bots/admin, retenção de 14 meses (`bin/limpar-analytics.php`), página `/privacidade`, painel em `/{ADMIN_PATH}/visao-geral` com seletor de período (Hoje/7/30/90d), gráfico SVG acessível, funil, tabela ordenável de livros, CSV e cache de 5 min. |
| **SEO Técnico & Conteúdo Indexável** | Concluído | `robots.txt` liberando `/api/public/` + `X-Robots-Tag: noindex` em JSON; SSR textual real em `#root` + `<noscript>`; `sitemap.xml` com `lastmod` real, `image:image`, `ETag`/`Last-Modified`; `.htaccess` canônico (HTTPS, sem `www`, sem barra final, HSTS); páginas `/materiais/{slug}` (`LearningResource` + `Link: canonical` no PDF) e `/livros/tema/{tag}`; JSON-LD `Book`/`Offer`/`ItemList`/`Person`; `AdminConfiguracoesPage` (GSC, Bing, Analytics e textos de temas); imagem OG `1200×630` e guia [docs/SEO.md](SEO.md). |
| **Vitrine & Página do Livro** | Concluído | `BookCard` editorial, `BookDetailModal` (bottom sheet em tela cheia no celular, zoom na capa, focus trap, Esc, retorno de foco, vídeo sob demanda, WhatsApp/copiar link, anterior/próximo) e rota dedicada indexável `/livros/{slug}` (`LivroDetalhePage`). |
| **Home Orientada à Conversão** | Concluído | `HomeHeroSection` compacto (vitrine de livros visível já na 1ª dobra móvel), Destaques controlados por `destaque` e `ordem`, prova de valor acadêmica com contagens reais do banco, e PDFs por série abaixo. `MagicFlipCard` movido para `/curiosidades`. |
| **Cross-sell nos Materiais e Busca** | Concluído | `RecommendedBooksBanner` integrado em `EnsinoMedioPage` (livros recomendados por série/disciplina) e `BuscaPage` (recomendações por tema pesquisado). |
| **Rastreio de Cliques & Admin** | Concluído | `POST /api/public/cliques-compra` não bloqueante (`sendBeacon` / `fetch keepalive`) com rate limit anti-spam; relatório de cliques por livro e por loja (30 dias) em `AdminDashboardPage`; formulário de livro com N lojas reordenáveis (drag-and-drop) e recorte 3:4 em WebP (`CoverCropField`). |
| **SEO, Imagens WebP & Acessibilidade** | Concluído | `SeoService` (injeção SSR de title, meta description, Open Graph, Twitter Card, JSON-LD `Book`/`Organization`/`BreadcrumbList` e HTTP 404 real), `SeoController` (`/sitemap.xml` e `/robots.txt` sem expor `ADMIN_PATH`), variantes WebP responsivas (`_opt/*.webp`), code-splitting (`React.lazy`), navegação móvel inferior (`MobileBottomNav`), alvos ≥ 44px e VLibras. |

---

## Rotas Principais

- **Públicas (SPA React + Metadados SSR PHP):**
  - `/` — Hero compacto, vitrine de livros (Destaques + catálogo), prova de valor do autor e PDFs gratuitos por série
  - `/livros` — Livraria autoral completa com Destaques e filtros por tags reais do banco
  - `/livros/{slug}` — Página individual indexável e compartilhável de cada livro (com anterior/próximo e obras relacionadas)
  - `/ensino-medio?serie=1|2|3` — Listas de exercícios, material teórico e livros recomendados para a série
  - `/curiosidades` — Cartão interativo `MagicFlipCard`, simulador algébrico e acervo de Matemágicas
  - `/sobre` — Trajetória acadêmica do Prof. Me. Richard e biografias dos Pais da Física
  - `/contato` — Formulário de contato com validação e CSRF
  - `/busca?q=termo` — Busca unificada FULLTEXT em livros, publicações e PDFs com recomendação contextual
- **SEO & Downloads Seguros (PHP):**
  - `/sitemap.xml` — Mapa XML gerado dinamicamente em PHP com páginas públicas e todos os `/livros/{slug}`
  - `/robots.txt` — Diretivas de indexação sem expor `ADMIN_PATH`
  - `/download/{tipo}/{id}` — Download/visualização segura de PDFs fora do webroot (`storage/pdfs/`)
- **API de Conversão:**
  - `POST /api/public/cliques-compra` — Registro não bloqueante de cliques em lojas (`rel="noopener noreferrer sponsored"`)
- **Gestão Administrativa Discreta (`ADMIN_PATH`, acesso apenas pelo ícone de livro no rodapé):**
  - `/{ADMIN_PATH}` — Acesso restrito (`noindex, nofollow, noarchive`)
  - `/{ADMIN_PATH}/visao-geral` — Conversão de cliques (30 dias), métricas do acervo e auditoria (`/{ADMIN_PATH}/painel` redireciona automaticamente)
  - `/{ADMIN_PATH}/posts`, `/posts/novo`, `/posts/{id}/editar` — Livros e publicações (recorte de capa 3:4, N lojas HTTPS com drag-and-drop, vídeo, formato, tags, destaque e ordem)
  - `/{ADMIN_PATH}/anexos` — Materiais em PDF
  - `/{ADMIN_PATH}/categorias` — Categorias e disciplinas
  - `/{ADMIN_PATH}/mensagens` — Mensagens recebidas pelo formulário de contato
  - `/{ADMIN_PATH}/assistente` — Assistente do Prof. Richard (configurações, FAQ, simulador, sem resposta e métricas)
  - `/{ADMIN_PATH}/admins` — Gestão de administradores
