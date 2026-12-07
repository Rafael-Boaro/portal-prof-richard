# Guia Prático de SEO — Portal Prof. Richard

> Passo a passo operacional para o dono do site cadastrar o portal no Google e no Bing, acompanhar a indexação e fortalecer a autoridade do domínio.
>
> **Nota honesta:** nenhuma configuração técnica pode garantir uma posição específica no Google ou no Bing — o ranqueamento depende da relevância do conteúdo, da concorrência e da autoridade construída ao longo do tempo. O objetivo desta etapa é deixar o portal **tecnicamente elegível, rápido no celular, sem bloqueios de rastreamento e muito bem descrito** para buscadores e redes sociais.

---

## 1. Antes de tudo: confira o domínio canônico no servidor

No arquivo `.env` da hospedagem (Hostinger), defina o endereço oficial real do site **com `https://` e sem `www.`**, sem barra no final:

```env
APP_URL=https://seudominioreal.com.br
```

- O `.htaccess` do portal já redireciona automaticamente (`301`) acessos em `http://`, acessos com `www.` e URLs com barra final sobrando para a versão canônica escolhida.
- **Nunca** deixe `APP_URL=https://seudominio.com.br` em produção, pois o `canonical` e o `sitemap.xml` usam exatamente esse valor.

---

## 2. Verificar o domínio no Google Search Console (sem mexer em código)

1. Acesse [Google Search Console](https://search.google.com/search-console) com a conta Google do professor.
2. Clique em **Adicionar propriedade** e escolha **Prefixo do URL** informando `https://seudominioreal.com.br` (ou **Domínio** via registro TXT no DNS da Hostinger, se preferir).
3. Na opção **Tag HTML**, o Google exibirá algo como:
   `<meta name="google-site-verification" content="CODIGO_AQUI" />`
4. Copie **apenas o código** (`CODIGO_AQUI`), entre no painel do portal (`/{ADMIN_PATH}` → **Configurações & SEO**), cole no campo **Google Search Console** e clique em **Salvar Configurações**.
   - O `SeoService` injeta a tag automaticamente em todas as páginas — **não é necessário fazer novo build nem redeploy**.
5. Volte ao Google Search Console e clique em **Verificar**.

---

## 3. Enviar o Sitemap e pedir indexação inicial

1. No menu lateral do Google Search Console, abra **Sitemaps**.
2. No campo *Adicionar um novo sitemap*, digite `sitemap.xml` (URL completa: `https://seudominioreal.com.br/sitemap.xml`) e clique em **Enviar**.
   - O sitemap é gerado dinamicamente em PHP e já lista: Home, `/livros`, cada `/livros/{slug}` (com a imagem da capa), os temas `/livros/tema/{tag}`, `/ensino-medio`, cada `/materiais/{slug}`, `/curiosidades`, `/sobre`, `/contato` e `/privacidade`, com datas reais (`lastmod`).
3. Use a barra superior **Inspeção de URL** para testar e clicar em **Solicitar indexação** nas páginas mais estratégicas:
   - `/` (Página inicial)
   - `/livros` (Catálogo completo)
   - As páginas `/livros/{slug}` dos principais livros (ex.: Prova Paulista e coleção MAXIMA)
   - `/ensino-medio` e alguns materiais muito procurados em `/materiais/{slug}` (ex.: Cinemática, Função Exponencial, Eletrodinâmica)

---

## 4. Importar automaticamente no Bing Webmaster Tools

1. Acesse [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. Escolha **Importar do Google Search Console** (leva menos de 1 minuto) — ou, se preferir verificação manual por meta tag (`msvalidate.01`), cole o código no painel do portal em **Configurações & SEO → Bing Webmaster Tools** e salve.
3. Confirme que `https://seudominioreal.com.br/sitemap.xml` aparece como enviado e sem erros.

---

## 5. Como melhorar os textos no painel do portal

No painel administrativo (`/{ADMIN_PATH}`), você pode otimizar cada página sem tocar em código:

- **Livros (`Publicações → Editar`):**
  - Preencha **Título SEO** (ideal até ~60 caracteres, incluindo o nome do livro e o tema, ex.: *Matemática da Prova Paulista 1ª Série — Livro Prof. Richard*).
  - Preencha **Meta Description** (ideal até ~155 caracteres, destacando o benefício prático: questões resolvidas, passo a passo, público-alvo).
  - Preencha **Ficha Técnica (Schema.org)** apenas com dados reais que você tiver (ISBN, editora, data de publicação, nº de páginas e preço real). Se deixar o preço vazio, o portal não inventa oferta.
  - Se precisar melhorar o **slug** de um livro ou material, o sistema cria automaticamente um redirecionamento `301` do endereço antigo para o novo.
- **Materiais PDF (`Materiais PDF → Editar`):**
  - Capriche no título e na descrição de temas muito buscados (ex.: *"Lista de exercícios de Cinemática com gabarito em PDF — 1º Ano EM"*).
- **Temas (`Configurações & SEO → Landing Pages de Temas`):**
  - Escreva um parágrafo introdutório claro para cada coleção (`/livros/tema/prova-paulista`, `/livros/tema/software-maxima`, etc.).

---

## 6. Backlinks legítimos que fortalecem o site

Links reais apontando de perfis oficiais para o seu domínio ajudam os buscadores a reconhecerem o portal como referência oficial do autor:

1. **Amazon Author Central (Página de Autor na Amazon):** adicione a URL do portal na biografia do autor e nos links oficiais.
2. **Canal do YouTube:** inclua o link direto da página do livro (`/livros/{slug}`) na descrição dos vídeos de apresentação de cada obra (os 5 livros que já têm vídeo no YouTube são excelentes pontos de entrada).
3. **Currículo Lattes (CNPq) e perfis acadêmicos:** cadastre o endereço do portal na seção de *Endereço Profissional / Homepage*.
4. **Perfis institucionais e redes sociais:** bio do Instagram, LinkedIn, páginas de divulgação da Etec/UNIP ou apresentações de aula (QR Code nos PDFs apontando para `/livros` ou `/materiais/{slug}`).
5. **Evite atalhos prejudiciais:** não compre pacotes de backlinks nem troque links em diretórios artificiais — isso pode gerar penalização manual no Google.

---

## 7. Rotina simples de acompanhamento (15 min/mês)

- No painel do portal (`/{ADMIN_PATH}/visao-geral`), acompanhe mensalmente:
  - Visitantes únicos, páginas mais vistas e origem do tráfego (Google, Bing, WhatsApp, YouTube).
  - Tabela **Desempenho por Livro**: livros com muitas aberturas e poucos cliques podem precisar de sinopse mais direta ou links adicionais de loja.
- No **Google Search Console → Desempenho**, veja quais termos os alunos estão digitando para chegar ao portal e use esses assuntos para criar novos resumos PDF (que recomendam automaticamente seus livros relacionados).
