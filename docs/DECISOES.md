# DECISÕES.md — Portal Prof. Richard

> Registro de decisões arquiteturais e técnicas tomadas durante a modernização.

---

## D01 — PHP puro + MySQL (sem Laravel/Symfony)
**Decisão:** Manter PHP puro sem framework pesado.  
**Motivo:** Hospedagem compartilhada Hostinger (PHP 7.2 legado, agora alvo PHP 8.3+). Troca de plataforma exigiria mudança de hosting.  
**Data:** 2026-11

## D02 — Remoção completa de login/cadastro de alunos
**Decisão:** Alunos não precisam de conta. Todo conteúdo é público.  
**Motivo:** Simplicidade, segurança, e o fluxo real de uso (download de PDF) não exige autenticação.  
**Data:** 2026-11

## D03 — URL do painel admin configurável via .env (ADMIN_PATH)
**Decisão:** A URL do painel não contém "admin", "login" ou "painel". Valor padrão: `biblioteca`.  
**Motivo:** Segurança por obscuridade — dificulta ataques automatizados.  
**Data:** 2026-11

## D04 — Argon2id como algoritmo de hash de senha (bcrypt como fallback)
**Decisão:** Usar `PASSWORD_ARGON2ID` quando disponível, `PASSWORD_BCRYPT` cost=12 como fallback.  
**Motivo:** Argon2id é o estado-da-arte em resistência a GPU e side-channel. Rehash automático ao login.  
**Data:** 2026-11

## D05 — Token "manter conectado" com selector + validator (não a senha em cookie)
**Decisão:** Cookie contém `selector:validator`. Apenas o hash SHA-256 do validator fica no banco.  
**Motivo:** Mesmo que o banco seja comprometido, os tokens não são aproveitáveis sem o validator original.  
**Data:** 2026-11

## D06 — SameSite=Strict para cookies de sessão e remember-me
**Decisão:** Cookies de sessão e "manter conectado" com `SameSite=Strict`.  
**Motivo:** Previne CSRF via cookies em qualquer cross-site request.  
**Correção registrada:** O modelo anterior havia configurado `SameSite=Lax` por engano. Corrigido para `Strict`.  
**Data:** 2026-11

## D07 — Upload de PDFs fora do webroot (storage/pdfs/)
**Decisão:** Arquivos PDF em `storage/pdfs/`, servidos via PHP (`DownloadController`) e nunca expostos diretamente.  
**Motivo:** Impede acesso direto a arquivos por URL. Permite contagem de downloads e controle de acesso futuro.  
**Data:** 2026-11

## D08 — Editor rich text via CDN (TinyMCE)
**Decisão:** Usar TinyMCE via CDN no painel admin para edição de conteúdo rico.  
**Motivo:** Sem necessidade de Node.js/bundler no ambiente de hospedagem.  
**Data:** 2026-11

## D09 — Migrações SQL versionadas (001–010) com comentário de rollback
**Decisão:** Cada migração tem um comentário `-- Rollback: DROP TABLE ...` no topo.  
**Motivo:** Permite reverter manualmente em caso de problema, sem ferramenta externa.  
**Data:** 2026-11

## D10 — VLibras mantido na interface pública
**Decisão:** O widget de Libras (vlibras.gov.br) é mantido.  
**Motivo:** Acessibilidade para alunos surdos. Não impacta segurança. Responde à pergunta aberta #2 do CONTEXTO.md.  
**Data:** 2026-11

## D11 — Contato via mail() nativo (sem PHPMailer)
**Decisão:** O formulário de contato usa `mail()` nativo do PHP.  
**Motivo:** Simplicidade. PHPMailer é overhead para o único caso de uso (aluno → professor). Se necessário no futuro, PHPMailer pode ser adicionado via Composer.  
**Data:** 2026-11

## D12 — Busca pública integrada com FULLTEXT (posts e PDFs)
**Decisão:** Criação da rota `/busca` com `SearchController` unificando busca FULLTEXT e fallback `LIKE` em publicações e materiais PDF.  
**Motivo:** Atende ao fluxo essencial do estudante de localizar materiais por tema/assunto rapidamente sem depender de navegação série por série.  
**Data:** 2026-11

## D13 — Uploads com validação MIME real (\finfo) e renomeação por UUID
**Decisão:** Qualquer upload de arquivo (PDF ou imagem) é verificado via `\finfo` inspecionando o cabeçalho binário real, validando extensão em whitelist estrita e renomeando com UUID v4 aleatório.  
**Motivo:** Evita ataques de File Upload Bypass, execução de WebShells e sobrescrita acidental de arquivos.  
**Data:** 2026-11

## D14 — Prevenção de auto-desativação de administrador
**Decisão:** O `AdminsController` bloqueia explicitamente a desativação da conta do administrador atualmente autenticado na sessão.  
**Motivo:** Previne lockout acidental do único administrador em atividade no sistema.  
**Data:** 2026-11

## D15 — Catálogo de livros 100% orientado ao banco (`posts.links_compra`, `video_url`, `formato` e `tags`)
**Decisão:** Remover mapas estáticos de links e inferência de tags por título no frontend (`booksPurchaseLinks.ts` e `fallbackData.ts`), migrando os links diretos HTTPS reais, vídeos do YouTube (`video_url`), formatos verificáveis (`formato`) e tags temáticas (`post_tag`) para o MySQL/MariaDB via migração `013`.  
**Motivo:** Garante fonte única de verdade editável no painel administrativo, elimina peso desnecessário no bundle JS (~50 KB) e impede exibição de URLs de busca disfarçadas como links diretos de loja.  
**Data:** 2026-12

## D16 — Rastreio anônimo de cliques de compra em conformidade com a LGPD (`cliques_compra`)
**Decisão:** Criar a tabela `cliques_compra` (migração `014`) alimentada por `navigator.sendBeacon` / `fetch(..., { keepalive: true })` em `POST /api/public/cliques-compra`, armazenando apenas o hash irreversível `HMAC-SHA256(ip, APP_SECRET)` com rate limit anti-spam (15 cliques/min por hash e deduplicação de 15s por livro+loja).  
**Motivo:** Mede a conversão real por livro e por loja nos últimos 30 dias no dashboard administrativo sem bloquear a navegação externa do comprador nem armazenar dados pessoais identificáveis (IP puro).  
**Data:** 2026-12

## D17 — Remoção definitiva das tabelas legadas de alunos (`usuarios_profr` e `mensagens`) e rota interna neutra
**Decisão:** Excluir as tabelas legadas `mensagens` e `usuarios_profr` na migração `015` (após preservação prévia de administradores ativos em `admins`) e renomear a sub-rota principal do painel de `/{ADMIN_PATH}/painel` para `/{ADMIN_PATH}/visao-geral` (mantendo redirecionamento interno de compatibilidade).  
**Motivo:** Elimina qualquer resquício de cadastro/chat de estudantes no banco e assegura que nenhuma URL pública ou administrativa ativa exponha os termos "admin", "login" ou "painel", mantendo o caminho fora do `sitemap.xml` e do `robots.txt`.  
**Data:** 2026-12

## D18 — Injeção SSR leve de SEO sobre o shell da SPA (`SeoService` + `SeoController`)
**Decisão:** O `Router` PHP injeta dinamicamente `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph (`og:image` com capa real do livro), Twitter Cards, JSON-LD (`Book`, `Organization`, `BreadcrumbList`, `WebSite`) e códigos HTTP reais (`200`/`404`) sobre `public/index.html`, além de gerar `/sitemap.xml` e `/robots.txt` em PHP.  
**Motivo:** Compatível com hospedagem compartilhada sem Node.js (Hostinger), permitindo que crawlers que não executam JavaScript (como pré-visualização do WhatsApp, redes sociais e indexadores) leiam metadados ricos de `/livros/{slug}` instantaneamente.  
**Data:** 2026-12

## D19 — Pipeline de imagens responsivas WebP (`_opt/*.webp`) + recorte 3:4 no Admin
**Decisão:** Gerar variantes WebP responsivas (`400w` e `800w`, nomes ASCII puros) em `public/assets/images/_opt/` servidas via `<picture srcset>` com `width`/`height` explícitos, além de oferecer recorte interativo 3:4 em `<canvas>` (exportando WebP) no formulário administrativo de livros.  
**Motivo:** Reduz o peso das capas e fotos de até 3,7 MB para ~15–37 KB na primeira dobra móvel, eliminando Cumulative Layout Shift (CLS) e viabilizando pré-visualização rápida no WhatsApp.  
**Data:** 2026-12

## D20 — Arquitetura de informação voltada à conversão literária e cross-sell pedagógico
**Decisão:** Compactar o hero da Home (~230 px no celular, sem imagens pesadas), posicionar a vitrine de livros (carrossel com snap móvel para Destaques + grade completa) já na primeira dobra do celular, mover o `MagicFlipCard` para `/curiosidades` e inserir recomendações contextuais de livros (`RecommendedBooksBanner`) nas páginas de Ensino Médio e Busca.  
**Motivo:** Alinha o tráfego orgânico de estudantes que baixam PDFs gratuitos ao objetivo central de venda das obras autorais do Prof. Richard.  
**Data:** 2026-12

## D21 — Analytics próprio sem cookies e sem IP puro com rotação diária (LGPD)
**Decisão:** Implementar coleta de visitas (`POST /api/public/visita`) e aberturas de livros (`POST /api/public/eventos-livro`) utilizando `HMAC-SHA256(ip + user_agent + YYYY-MM-DD, APP_SECRET)` com tabelas agregadas diárias permanentes (`analytics_daily_*`) e retenção máxima de 14 meses para registros brutos (`bin/limpar-analytics.php` + limpeza preguiçosa). Remover qualquer fallback estático de chave: se `APP_SECRET` estiver vazio, a coleta é desativada com registro no log.  
**Motivo:** Permite medir visitantes únicos, funil de livros e origens de tráfego com total respeito à privacidade (sem cookies, sem rastreamento entre dias, sem IP puro) e consultas rápidas em hospedagem compartilhada (cache de 5 min em `storage/cache/`).  
**Data:** 2026-12

## D22 — Liberação de `/api/public/` no `robots.txt` com `X-Robots-Tag: noindex` em JSON
**Decisão:** Permitir explicitamente `Allow: /api/public/` antes de `Disallow: /api/` no `robots.txt` (sem expor `ADMIN_PATH`) e enviar `X-Robots-Tag: noindex, nofollow` em todas as respostas `Response::json()`.  
**Motivo:** Permite que Googlebot e Bingbot renderizem a SPA React buscando o catálogo real, ao mesmo tempo em que impede que URLs JSON sejam indexadas nos resultados de busca.  
**Data:** 2026-12

## D23 — Injeção SSR de conteúdo textual real em `#root` + `<noscript>`
**Decisão:** Evoluir o `SeoService` para injetar marcação semântica real (`<h1>`, descrição, links de livros com capas/alt e listas por série/material) dentro de `<div id="root">...</div>` acompanhado de `<noscript>`, substituído automaticamente pelo React na montagem.  
**Motivo:** Garante indexação imediata do conteúdo textual e dos links internos mesmo antes da fila de renderização JavaScript dos buscadores.  
**Data:** 2026-12

## D24 — Páginas dedicadas de materiais (`/materiais/{slug}`) e temas (`/livros/tema/{tag}`) + `Link: rel="canonical"` nos PDFs
**Decisão:** Criar páginas HTML indexáveis para cada PDF (schema `LearningResource` + cross-sell de livros) e para cada coleção temática (`CollectionPage` + `ItemList`), enviando `Link: <URL>/materiais/{slug}; rel="canonical"` no `DownloadController` e redirecionamento `301` automático (`slug_redirects`) quando um slug é editado no admin.  
**Motivo:** Captura buscas orgânicas de alta intenção estudantil (ex.: listas de exercícios em PDF por tema) convertendo esse tráfego para a vitrine de livros sem duplicar PDFs crus nos resultados de busca.  
**Data:** 2026-12

## D25 — Schema.org rigoroso sem dados inventados e verificação de buscadores via `settings`
**Decisão:** Emitir `isbn`, `publisher`, `datePublished`, `numberOfPages`, `workExample` e `Offer` em `schema.org/Book` exclusivamente quando preenchidos com dados reais no admin; armazenar códigos de verificação do Google Search Console (`google-site-verification`) e Bing (`msvalidate.01`) na tabela `settings` para injeção dinâmica pelo `SeoService`.  
**Motivo:** Mantém conformidade com as diretrizes de dados estruturados do Google e dispensa novo deploy quando o proprietário configura ou atualiza ferramentas de webmaster.  
**Data:** 2026-12

## D26 — Assistente do Prof. Richard 100% baseado em regras e acervo real (sem IA externa)
**Decisão:** Implementar `src/Services/Bot/` (`BotEngine`, `TextNormalizer`, `IntentClassifier`, `Retriever`, `ResponseBuilder` e interface `AnswerProvider`) respondendo exclusivamente com dados reais de `posts`, `attachments`, `categories`, `tags` e `bot_conhecimento` (migração `018`), com cache curto de 5 min em `storage/cache/`, limiar configurável de confiança (padrão `0.35`) e fallback honesto para `/contato`.  
**Motivo:** Elimina alucinações, custos de API externa e latência (média ~1,4 ms), mantém compatibilidade total com hospedagem compartilhada PHP 8.3 + MySQL e deixa pronta a interface `AnswerProvider` para um provedor LLM opcional no futuro.  
**Data:** 2026-12

## D27 — Privacidade LGPD e proteção contra abuso no Assistente (`bot_logs`)
**Decisão:** Usar `HMAC-SHA256(ip|ua|YYYY-MM-DD, APP_SECRET)` com rotação diária (desativando o bot automaticamente se `APP_SECRET` estiver vazio), rate limit de 20 msgs/min e 200 msgs/dia por hash, validação CSRF/Origin, limite de 300 caracteres, mascaramento automático de e-mails/CPFs/telefones antes de gravar `bot_logs` e retenção automática de 90 dias.  
**Motivo:** Permite melhorar a base de FAQ via relatório de "Perguntas sem resposta" sem armazenar IP puro nem dados pessoais identificáveis.  
**Data:** 2026-12

## D28 — Preservação de duas versões (SEM BOT e COM BOT) com feature flag e empacotador
**Decisão:** Manter tags Git imutáveis `v-sem-bot` (branch `versao-sem-bot`) e `v-com-bot` (branch `feature/bot`), migração `018` puramente aditiva e reversível, feature flag `BOT_ENABLED` no `.env` + `bot_ativo` em `settings`, carregamento `React.lazy` em tempo ocioso (`AssistenteWidget` só é baixado quando ativo) e script `bin/empacotar-versoes.sh` gerando dois ZIPs de deploy em `releases/`.  
**Motivo:** Garante reversão imediata sem risco, zero impacto de performance quando desligado e pacotes limpos sem `.env` ou dados pessoais para a Hostinger.  
**Data:** 2026-12
