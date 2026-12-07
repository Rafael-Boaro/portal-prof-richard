<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Request;
use App\Repositories\AttachmentRepository;
use App\Repositories\PostRepository;
use App\Repositories\SettingRepository;

class SeoService
{
    public static function resolveBaseUrl(): string
    {
        if (defined('APP_URL') && APP_URL !== '' && !str_contains(APP_URL, 'seudominio.com')) {
            $parsed = parse_url(rtrim(APP_URL, '/'));
            if (is_array($parsed) && !empty($parsed['scheme']) && !empty($parsed['host'])) {
                $host = preg_replace('/^www\./i', '', (string)$parsed['host']);
                $port = isset($parsed['port']) ? ':' . $parsed['port'] : '';
                return strtolower((string)$parsed['scheme']) . '://' . strtolower((string)$host) . $port;
            }
            return rtrim(APP_URL, '/');
        }

        if (defined('APP_ENV') && APP_ENV === 'production') {
            error_log('[SEO] APP_URL não configurado com domínio real no .env (usando HTTP_HOST como fallback).');
        }

        $scheme = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
            || (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https')
            ? 'https'
            : 'http';
        $host = preg_replace('/^www\./i', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost:8000'));
        return $scheme . '://' . $host;
    }

    public static function encodePublicAssetUrl(string $baseUrl, ?string $path): string
    {
        if ($path === null || trim($path) === '') {
            return $baseUrl . '/assets/images/og-default.jpg';
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }
        $segments = explode('/', ltrim($path, '/'));
        $encoded  = array_map(static fn (string $seg): string => rawurlencode(rawurldecode($seg)), $segments);
        return $baseUrl . '/' . implode('/', $encoded);
    }

    /**
     * Injetor SSR sobre public/index.html:
     * - Metadados únicos (<title>, description, canonical, OG, Twitter, JSON-LD, GSC/Bing)
     * - Conteúdo textual real dentro de <div id="root">...</div> + <noscript> para crawlers
     * - Status HTTP real (200 / 404)
     *
     * @return array{html: string, status: int}
     */
    public static function renderSpaHtml(string $spaTemplatePath, Request $request): array
    {
        $html     = (string)file_get_contents($spaTemplatePath);
        $uri      = $request->getUri();
        $baseUrl  = self::resolveBaseUrl();
        $settings = (new SettingRepository())->allAssoc();

        $adminPrefix = '/' . (defined('ADMIN_PATH') ? ADMIN_PATH : 'biblioteca');
        if ($uri === $adminPrefix || str_starts_with($uri, $adminPrefix . '/')) {
            $metaBlock = self::buildMetaBlock([
                'title'       => 'Acesso — Portal',
                'description' => 'Área restrita de gestão do acervo.',
                'canonical'   => null,
                'robots'      => 'noindex, nofollow, noarchive, nosnippet',
                'ogType'      => 'website',
                'ogImage'     => null,
                'jsonLd'      => null,
            ], []);
            return ['html' => self::injectIntoTemplate($html, $metaBlock, ''), 'status' => 200];
        }

        $defaultOg = $baseUrl . '/assets/images/og-default.jpg';

        // 1. Landing page por tema: /livros/tema/{tag}
        if (preg_match('#^/livros/tema/([a-z0-9-]+)$#', $uri, $m)) {
            $tagSlug = $m[1];
            $found   = (new PostRepository())->findBooksByTagSlug($tagSlug);
            if (!$found || empty($found['livros'])) {
                return self::renderNotFound($html, $baseUrl, $defaultOg, $settings, 'Tema não encontrado — Portal Prof. Richard');
            }

            $tag       = $found['tag'];
            $books     = $found['livros'];
            $canonical = $baseUrl . '/livros/tema/' . rawurlencode($tagSlug);
            $title     = !empty($tag['seo_title'])
                ? (string)$tag['seo_title']
                : 'Livros de ' . $tag['nome'] . ' — Prof. Me. Richard';
            $desc = !empty($tag['seo_description'])
                ? (string)$tag['seo_description']
                : (!empty($tag['descricao'])
                    ? self::truncate((string)$tag['descricao'], 160)
                    : 'Coleção de livros autorais sobre ' . $tag['nome'] . ' do Prof. Me. Richard.');

            $itemList = [];
            foreach ($books as $i => $b) {
                $itemList[] = [
                    '@type'    => 'ListItem',
                    'position' => $i + 1,
                    'url'      => $baseUrl . '/livros/' . rawurlencode((string)$b['slug']),
                    'name'     => (string)$b['titulo'],
                ];
            }

            $jsonLd = [
                '@context' => 'https://schema.org',
                '@graph'   => [
                    self::organizationSchema($baseUrl),
                    self::breadcrumbSchema($baseUrl, [
                        ['Início', '/'],
                        ['Livros', '/livros'],
                        [(string)$tag['nome'], '/livros/tema/' . rawurlencode($tagSlug)],
                    ]),
                    [
                        '@type'           => 'CollectionPage',
                        'name'            => $title,
                        'description'     => $desc,
                        'url'             => $canonical,
                        'mainEntity'      => [
                            '@type'           => 'ItemList',
                            'itemListElement' => $itemList,
                        ],
                    ],
                ],
            ];

            $ssrBody = self::buildBooksListSsr(
                'Livros de ' . (string)$tag['nome'],
                (string)($tag['descricao'] ?? $desc),
                $books
            );

            $metaBlock = self::buildMetaBlock([
                'title'       => $title,
                'description' => $desc,
                'canonical'   => $canonical,
                'robots'      => 'index, follow',
                'ogType'      => 'website',
                'ogImage'     => !empty($books[0]['imagem_url'])
                    ? self::encodePublicAssetUrl($baseUrl, (string)$books[0]['imagem_url'])
                    : $defaultOg,
                'jsonLd'      => $jsonLd,
            ], $settings);

            return ['html' => self::injectIntoTemplate($html, $metaBlock, $ssrBody), 'status' => 200];
        }

        // 2. Página dedicada de livro: /livros/{slug}
        if (preg_match('#^/livros/([^/]+)$#', $uri, $m)) {
            $slug = rawurldecode($m[1]);
            $book = null;
            try {
                $candidate = (new PostRepository())->findBySlug($slug);
                if (
                    $candidate
                    && ($candidate['categoria_slug'] ?? '') === 'livros'
                    && ($candidate['status'] ?? '') === 'publicado'
                ) {
                    $book = $candidate;
                }
            } catch (\Throwable) {
                $book = null;
            }

            if (!$book) {
                return self::renderNotFound($html, $baseUrl, $defaultOg, $settings, 'Livro não encontrado — Portal Prof. Richard');
            }

            $title = !empty($book['seo_title'])
                ? (string)$book['seo_title']
                : ((string)$book['titulo'] . ' — Livro Prof. Me. Richard');
            $desc = !empty($book['seo_description'])
                ? (string)$book['seo_description']
                : trim((string)($book['descricao'] ?? ''));
            if ($desc === '') {
                $desc = 'Obra didática autoral do Prof. Me. Richard em Matemática, Física e Educação.';
            }
            $desc      = self::truncate($desc, 160);
            $canonical = $baseUrl . '/livros/' . rawurlencode((string)$book['slug']);
            $ogImage   = self::encodePublicAssetUrl($baseUrl, $book['imagem_url'] ?? null);

            $bookSchema = self::buildBookSchema($book, $baseUrl, $canonical, $desc, $ogImage);

            $jsonLd = [
                '@context' => 'https://schema.org',
                '@graph'   => [
                    self::organizationSchema($baseUrl),
                    self::breadcrumbSchema($baseUrl, [
                        ['Início', '/'],
                        ['Livros', '/livros'],
                        [(string)$book['titulo'], '/livros/' . rawurlencode((string)$book['slug'])],
                    ]),
                    $bookSchema,
                ],
            ];

            $ssrBody = self::buildBookDetailSsr($book);

            $metaBlock = self::buildMetaBlock([
                'title'       => $title,
                'description' => $desc,
                'canonical'   => $canonical,
                'robots'      => 'index, follow',
                'ogType'      => 'book',
                'ogImage'     => $ogImage,
                'jsonLd'      => $jsonLd,
            ], $settings);

            return ['html' => self::injectIntoTemplate($html, $metaBlock, $ssrBody), 'status' => 200];
        }

        // 3. Página indexável de material PDF: /materiais/{slug}
        if (preg_match('#^/materiais/([^/]+)$#', $uri, $m)) {
            $slug = rawurldecode($m[1]);
            $att  = null;
            try {
                $att = (new AttachmentRepository())->findBySlug($slug);
            } catch (\Throwable) {
                $att = null;
            }

            if (!$att) {
                return self::renderNotFound($html, $baseUrl, $defaultOg, $settings, 'Material não encontrado — Portal Prof. Richard');
            }

            $tipoLabel = ($att['tipo'] ?? '') === 'teorico'
                ? 'Material Teórico em PDF'
                : (($att['tipo'] ?? '') === 'lista' ? 'Lista de Exercícios em PDF' : 'Material Didático em PDF');
            $serieTxt = !empty($att['categoria_serie']) ? $att['categoria_serie'] . 'º Ano EM' : 'Ensino Médio';
            $discTxt  = (string)($att['categoria_nome'] ?? 'Matemática e Física');

            $title = !empty($att['seo_title'])
                ? (string)$att['seo_title']
                : sprintf('%s (%s — %s) — Portal Prof. Richard', $att['nome'], $discTxt, $serieTxt);
            $desc = !empty($att['seo_description'])
                ? (string)$att['seo_description']
                : self::truncate(
                    sprintf(
                        'Baixe grátis %s: %s (%s, %s). Material de apoio pedagógico do Prof. Me. Richard.',
                        strtolower($tipoLabel),
                        (string)($att['descricao'] ?: $att['nome']),
                        $discTxt,
                        $serieTxt
                    ),
                    160
                );
            $canonical = $baseUrl . '/materiais/' . rawurlencode((string)$att['slug']);

            $learningSchema = [
                '@type'                 => 'LearningResource',
                '@id'                   => $canonical . '#resource',
                'name'                  => (string)$att['nome'],
                'description'           => $desc,
                'url'                   => $canonical,
                'inLanguage'            => 'pt-BR',
                'isAccessibleForFree'   => true,
                'learningResourceType'  => $tipoLabel,
                'educationalLevel'      => $serieTxt,
                'about'                 => $discTxt,
                'encodingFormat'        => 'application/pdf',
                'author'                => [
                    '@type' => 'Person',
                    'name'  => 'Prof. Me. Richard',
                    'url'   => $baseUrl . '/sobre',
                ],
            ];

            $jsonLd = [
                '@context' => 'https://schema.org',
                '@graph'   => [
                    self::organizationSchema($baseUrl),
                    self::breadcrumbSchema($baseUrl, [
                        ['Início', '/'],
                        ['Ensino Médio', '/ensino-medio'],
                        [(string)$att['nome'], '/materiais/' . rawurlencode((string)$att['slug'])],
                    ]),
                    $learningSchema,
                ],
            ];

            $ssrBody = self::buildMaterialSsr($att, $tipoLabel, $discTxt, $serieTxt);

            $metaBlock = self::buildMetaBlock([
                'title'       => $title,
                'description' => $desc,
                'canonical'   => $canonical,
                'robots'      => 'index, follow',
                'ogType'      => 'website',
                'ogImage'     => $defaultOg,
                'jsonLd'      => $jsonLd,
            ], $settings);

            return ['html' => self::injectIntoTemplate($html, $metaBlock, $ssrBody), 'status' => 200];
        }

        // 4. Rotas estáticas públicas conhecidas
        $staticRoutes = [
            '/' => [
                'title'       => 'Livros & Materiais de Matemática e Física — Prof. Me. Richard',
                'description' => 'Conheça os livros autorais do Prof. Me. Richard (Prova Paulista, Cálculo, Geometria Analítica, MAXIMA e Matemágicas) e baixe listas de exercícios gratuitas.',
                'crumb'       => null,
            ],
            '/livros' => [
                'title'       => 'Livros do Prof. Me. Richard — Prova Paulista, Cálculo e MAXIMA',
                'description' => 'Vitrine completa de livros didáticos e científicos do Prof. Me. Richard com links oficiais de compra na Amazon e outras lojas.',
                'crumb'       => 'Livros',
            ],
            '/ensino-medio' => [
                'title'       => 'Materiais em PDF para o Ensino Médio — Portal Prof. Richard',
                'description' => 'Listas de exercícios e resumos teóricos gratuitos de Matemática e Física para o 1º, 2º e 3º ano do Ensino Médio.',
                'crumb'       => 'Ensino Médio',
            ],
            '/curiosidades' => [
                'title'       => 'Matemágicas & Curiosidades Matemáticas — Portal Prof. Richard',
                'description' => 'Truques algébricos interativos, paradoxos numéricos e curiosidades matemáticas explicadas passo a passo.',
                'crumb'       => 'Curiosidades',
            ],
            '/sobre' => [
                'title'       => 'Sobre o Prof. Me. Richard — Formação, Obras e Trajetória',
                'description' => 'Mestre em Educação (UNIARA), docente na Etec e UNIP desde 2001 e autor de livros de Matemática, Física e software MAXIMA.',
                'crumb'       => 'Sobre',
            ],
            '/contato' => [
                'title'       => 'Fale com o Professor Richard — Portal Prof. Richard',
                'description' => 'Entre em contato com o Prof. Me. Richard para dúvidas sobre livros, listas de exercícios ou convites acadêmicos.',
                'crumb'       => 'Contato',
            ],
            '/busca' => [
                'title'       => 'Pesquisar Livros e Materiais em PDF — Portal Prof. Richard',
                'description' => 'Pesquisa integrada em livros autorais, listas de exercícios e materiais teóricos de Matemática e Física.',
                'crumb'       => 'Busca',
            ],
            '/privacidade' => [
                'title'       => 'Privacidade e Estatísticas Anônimas — Portal Prof. Richard',
                'description' => 'Saiba como o Portal Prof. Richard mede visitas de forma anônima, sem cookies de rastreamento e sem identificar pessoas.',
                'crumb'       => 'Privacidade',
            ],
        ];

        if (!isset($staticRoutes[$uri])) {
            return self::renderNotFound($html, $baseUrl, $defaultOg, $settings, 'Página não encontrada — Portal Prof. Richard');
        }

        $cfg       = $staticRoutes[$uri];
        $canonical = $baseUrl . ($uri === '/' ? '/' : $uri);
        $graph     = [self::organizationSchema($baseUrl)];
        $ssrBody   = '';

        try {
            $postRepo = new PostRepository();
            $attRepo  = new AttachmentRepository();

            if ($uri === '/') {
                $books   = $postRepo->byCategory('livros', 20);
                $graph[] = [
                    '@type'           => 'WebSite',
                    '@id'             => $baseUrl . '/#website',
                    'url'             => $baseUrl . '/',
                    'name'            => 'Portal Prof. Richard',
                    'inLanguage'      => 'pt-BR',
                    'potentialAction' => [
                        '@type'       => 'SearchAction',
                        'target'      => $baseUrl . '/busca?q={search_term_string}',
                        'query-input' => 'required name=search_term_string',
                    ],
                ];
                $ssrBody = self::buildHomeSsr($books, $attRepo->summaryBySerie());
            } elseif ($uri === '/livros') {
                $books    = $postRepo->byCategory('livros', 100);
                $tags     = $postRepo->allBookTagsWithMeta();
                $itemList = [];
                foreach ($books as $idx => $b) {
                    $itemList[] = [
                        '@type'    => 'ListItem',
                        'position' => $idx + 1,
                        'url'      => $baseUrl . '/livros/' . rawurlencode((string)$b['slug']),
                        'name'     => (string)$b['titulo'],
                    ];
                }
                $graph[] = self::breadcrumbSchema($baseUrl, [['Início', '/'], ['Livros', '/livros']]);
                $graph[] = [
                    '@type'           => 'ItemList',
                    'name'            => 'Livros do Prof. Me. Richard',
                    'itemListElement' => $itemList,
                ];
                $ssrBody = self::buildBooksListSsr(
                    'Livros do Prof. Me. Richard',
                    $cfg['description'],
                    $books,
                    $tags
                );
            } elseif ($uri === '/ensino-medio') {
                $graph[] = self::breadcrumbSchema($baseUrl, [['Início', '/'], ['Ensino Médio', '/ensino-medio']]);
                $ssrBody = self::buildEnsinoMedioSsr($attRepo->allForSitemap());
            } elseif ($uri === '/sobre') {
                $graph[] = self::breadcrumbSchema($baseUrl, [['Início', '/'], ['Sobre', '/sobre']]);
                $graph[] = [
                    '@type'       => 'Person',
                    '@id'         => $baseUrl . '/sobre#autor',
                    'name'        => 'Prof. Me. Richard',
                    'jobTitle'    => 'Professor de Matemática e Física e Autor de Livros Didáticos',
                    'url'         => $baseUrl . '/sobre',
                    'image'       => $baseUrl . '/assets/images/professor.jpeg',
                    'worksFor'    => [
                        ['@type' => 'EducationalOrganization', 'name' => 'Etec Prof. Rodolpho José Del Guerra (Centro Paula Souza)'],
                        ['@type' => 'EducationalOrganization', 'name' => 'Universidade Paulista (UNIP)'],
                    ],
                    'alumniOf'    => [
                        ['@type' => 'CollegeOrUniversity', 'name' => 'UNIARA — Mestrado em Educação'],
                        ['@type' => 'CollegeOrUniversity', 'name' => 'IFSP — Especialização em Educação'],
                    ],
                    'knowsAbout'  => ['Matemática', 'Física', 'Software MAXIMA', 'Prova Paulista', 'Cálculo', 'Geometria Analítica'],
                ];
                $ssrBody = self::buildSimpleSsr(
                    'Prof. Me. Richard — Formação Acadêmica, Obras e Trajetória',
                    'Professor desde 2001 dedicado ao ensino da Matemática e da Física. Mestre em Educação (UNIARA), especialista pelo IFSP, docente na Etec (Centro Paula Souza) e UNIP, e autor de livros sobre Prova Paulista, Cálculo e software MAXIMA.'
                );
            } else {
                if ($cfg['crumb'] !== null) {
                    $graph[] = self::breadcrumbSchema($baseUrl, [['Início', '/'], [$cfg['crumb'], $uri]]);
                }
                $ssrBody = self::buildSimpleSsr($cfg['title'], $cfg['description']);
            }
        } catch (\Throwable $e) {
            error_log('[SeoService SSR] ' . $e->getMessage());
            $ssrBody = self::buildSimpleSsr($cfg['title'], $cfg['description']);
        }

        $metaBlock = self::buildMetaBlock([
            'title'       => $cfg['title'],
            'description' => $cfg['description'],
            'canonical'   => $canonical,
            'robots'      => ($uri === '/busca' ? 'noindex, follow' : 'index, follow'),
            'ogType'      => 'website',
            'ogImage'     => $defaultOg,
            'jsonLd'      => [
                '@context' => 'https://schema.org',
                '@graph'   => $graph,
            ],
        ], $settings);

        return ['html' => self::injectIntoTemplate($html, $metaBlock, $ssrBody), 'status' => 200];
    }

    /**
     * Monta JSON-LD de schema.org/Book usando apenas dados reais preenchidos no banco.
     *
     * @param array<string, mixed> $book
     * @return array<string, mixed>
     */
    private static function buildBookSchema(
        array $book,
        string $baseUrl,
        string $canonical,
        string $desc,
        string $ogImage
    ): array {
        $schema = [
            '@type'       => 'Book',
            '@id'         => $canonical . '#book',
            'name'        => (string)$book['titulo'],
            'url'         => $canonical,
            'description' => $desc,
            'image'       => $ogImage,
            'inLanguage'  => 'pt-BR',
            'author'      => [
                '@type' => 'Person',
                'name'  => 'Prof. Me. Richard',
                'url'   => $baseUrl . '/sobre',
            ],
        ];

        if (!empty($book['isbn'])) {
            $schema['isbn'] = (string)$book['isbn'];
        }
        if (!empty($book['editora'])) {
            $schema['publisher'] = [
                '@type' => 'Organization',
                'name'  => (string)$book['editora'],
            ];
        }
        if (!empty($book['data_publicacao'])) {
            $schema['datePublished'] = (string)$book['data_publicacao'];
        }
        if (!empty($book['num_paginas']) && (int)$book['num_paginas'] > 0) {
            $schema['numberOfPages'] = (int)$book['num_paginas'];
        }
        if (!empty($book['formato']) && stripos((string)$book['formato'], 'book') !== false) {
            $schema['bookFormat'] = 'https://schema.org/EBook';
        }

        $links = is_array($book['links_compra'] ?? null) ? $book['links_compra'] : [];
        if (!empty($links)) {
            $workExamples = [];
            foreach ($links as $lnk) {
                if (empty($lnk['url'])) {
                    continue;
                }
                $ex = [
                    '@type' => 'Book',
                    'name'  => (string)$book['titulo'],
                    'url'   => (string)$lnk['url'],
                ];
                if (!empty($book['formato']) && stripos((string)$book['formato'], 'book') !== false) {
                    $ex['bookFormat'] = 'https://schema.org/EBook';
                }
                // Offer SOMENTE quando preço real for informado no admin
                if (isset($book['preco']) && $book['preco'] !== null && (float)$book['preco'] > 0) {
                    $ex['offers'] = [
                        '@type'         => 'Offer',
                        'url'           => (string)$lnk['url'],
                        'price'         => number_format((float)$book['preco'], 2, '.', ''),
                        'priceCurrency' => (string)($book['moeda'] ?? 'BRL'),
                        'availability'  => 'https://schema.org/InStock',
                    ];
                }
                $workExamples[] = $ex;
            }
            if (!empty($workExamples)) {
                $schema['workExample'] = $workExamples;
            }
        }

        return $schema;
    }

    /**
     * @param array<int, array{0: string, 1: string}> $items
     * @return array<string, mixed>
     */
    private static function breadcrumbSchema(string $baseUrl, array $items): array
    {
        $elements = [];
        foreach ($items as $idx => [$name, $path]) {
            $elements[] = [
                '@type'    => 'ListItem',
                'position' => $idx + 1,
                'name'     => $name,
                'item'     => $baseUrl . ($path === '/' ? '/' : $path),
            ];
        }
        return [
            '@type'           => 'BreadcrumbList',
            'itemListElement' => $elements,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function organizationSchema(string $baseUrl): array
    {
        return [
            '@type' => 'Organization',
            '@id'   => $baseUrl . '/#organization',
            'name'  => 'Portal Prof. Richard',
            'url'   => $baseUrl . '/',
            'logo'  => [
                '@type' => 'ImageObject',
                'url'   => $baseUrl . '/assets/images/logo.png',
            ],
        ];
    }

    /**
     * @param array<string, string> $settings
     * @return array{html: string, status: int}
     */
    private static function renderNotFound(
        string $html,
        string $baseUrl,
        string $defaultOg,
        array $settings,
        string $title
    ): array {
        $metaBlock = self::buildMetaBlock([
            'title'       => $title,
            'description' => 'Conteúdo não localizado no Portal Prof. Richard.',
            'canonical'   => null,
            'robots'      => 'noindex, follow',
            'ogType'      => 'website',
            'ogImage'     => $defaultOg,
            'jsonLd'      => null,
        ], $settings);
        $ssrBody = self::buildSimpleSsr('Página não encontrada', 'O endereço solicitado não foi encontrado. Explore nossos livros em /livros ou materiais em /ensino-medio.');
        return ['html' => self::injectIntoTemplate($html, $metaBlock, $ssrBody), 'status' => 404];
    }

    /**
     * @param array<int, array<string, mixed>> $books
     * @param array<int, array<string, mixed>> $seriesSummary
     */
    private static function buildHomeSsr(array $books, array $seriesSummary): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $out = '<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">';
        $out .= '<h1>Livros didáticos e materiais para dominar Matemática e Física — Prof. Me. Richard</h1>';
        $out .= '<p>Coleções autorais para a Prova Paulista, Cálculo, Geometria Analítica e software MAXIMA, além de listas de exercícios e resumos teóricos gratuitos em PDF para o Ensino Médio.</p>';
        $out .= '<section><h2>Livros do Professor Richard</h2><ul>';
        foreach ($books as $b) {
            $slug = rawurlencode((string)$b['slug']);
            $alt  = !empty($b['imagem_alt']) ? (string)$b['imagem_alt'] : ('Capa do livro ' . (string)$b['titulo']);
            $out .= '<li><a href="/livros/' . $slug . '">';
            if (!empty($b['imagem_url'])) {
                $out .= '<img src="' . $esc((string)$b['imagem_url']) . '" alt="' . $esc($alt) . '" width="120" height="160" /> ';
            }
            $out .= $esc((string)$b['titulo']) . '</a>';
            if (!empty($b['descricao'])) {
                $out .= '<p>' . $esc(self::truncate((string)$b['descricao'], 180)) . '</p>';
            }
            $out .= '</li>';
        }
        $out .= '</ul></section>';
        $out .= '<section><h2>Materiais Gratuitos do Ensino Médio</h2><ul>';
        foreach ($seriesSummary as $s) {
            $serie = (int)($s['serie'] ?? 0);
            $total = (int)($s['total'] ?? 0);
            $out .= '<li><a href="/ensino-medio?serie=' . $serie . '">' . $serie . 'º Ano do Ensino Médio (' . $total . ' PDFs gratuitos)</a></li>';
        }
        $out .= '</ul></section></main>';
        return $out;
    }

    /**
     * @param array<int, array<string, mixed>> $books
     * @param array<int, array<string, mixed>> $tags
     */
    private static function buildBooksListSsr(string $heading, string $intro, array $books, array $tags = []): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $out = '<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">';
        $out .= '<h1>' . $esc($heading) . '</h1>';
        $out .= '<p>' . $esc($intro) . '</p>';
        if (!empty($tags)) {
            $out .= '<nav aria-label="Temas de livros"><ul>';
            foreach ($tags as $t) {
                $out .= '<li><a href="/livros/tema/' . rawurlencode((string)$t['slug']) . '">' . $esc((string)$t['nome']) . '</a></li>';
            }
            $out .= '</ul></nav>';
        }
        $out .= '<ul>';
        foreach ($books as $b) {
            $alt = !empty($b['imagem_alt']) ? (string)$b['imagem_alt'] : ('Capa do livro ' . (string)$b['titulo']);
            $out .= '<li><a href="/livros/' . rawurlencode((string)$b['slug']) . '">';
            if (!empty($b['imagem_url'])) {
                $out .= '<img src="' . $esc((string)$b['imagem_url']) . '" alt="' . $esc($alt) . '" width="120" height="160" /> ';
            }
            $out .= $esc((string)$b['titulo']) . '</a>';
            if (!empty($b['descricao'])) {
                $out .= '<p>' . $esc((string)$b['descricao']) . '</p>';
            }
            $out .= '</li>';
        }
        $out .= '</ul></main>';
        return $out;
    }

    /**
     * @param array<string, mixed> $book
     */
    private static function buildBookDetailSsr(array $book): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $alt = !empty($book['imagem_alt']) ? (string)$book['imagem_alt'] : ('Capa do livro ' . (string)$book['titulo']);
        $out = '<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">';
        $out .= '<nav><a href="/">Início</a> &gt; <a href="/livros">Livros</a></nav>';
        $out .= '<h1>' . $esc((string)$book['titulo']) . '</h1>';
        $out .= '<p>Autor: Prof. Me. Richard</p>';
        if (!empty($book['imagem_url'])) {
            $out .= '<img src="' . $esc((string)$book['imagem_url']) . '" alt="' . $esc($alt) . '" width="240" height="320" />';
        }
        if (!empty($book['descricao'])) {
            $out .= '<p>' . $esc((string)$book['descricao']) . '</p>';
        }
        if (!empty($book['links_compra']) && is_array($book['links_compra'])) {
            $out .= '<h2>Onde comprar</h2><ul>';
            foreach ($book['links_compra'] as $lnk) {
                $out .= '<li><a href="' . $esc((string)$lnk['url']) . '" rel="noopener noreferrer sponsored">' . $esc((string)$lnk['store']) . '</a></li>';
            }
            $out .= '</ul>';
        }
        $out .= '</main>';
        return $out;
    }

    /**
     * @param array<string, mixed> $att
     */
    private static function buildMaterialSsr(array $att, string $tipoLabel, string $discTxt, string $serieTxt): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $out = '<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">';
        $out .= '<nav><a href="/">Início</a> &gt; <a href="/ensino-medio">Ensino Médio</a></nav>';
        $out .= '<h1>' . $esc((string)$att['nome']) . '</h1>';
        $out .= '<p>' . $esc($tipoLabel . ' — ' . $discTxt . ' — ' . $serieTxt) . '</p>';
        if (!empty($att['descricao'])) {
            $out .= '<p>' . $esc((string)$att['descricao']) . '</p>';
        }
        $out .= '<p><a href="' . $esc((string)$att['download_url']) . '">Baixar PDF gratuito</a></p>';
        $out .= '</main>';
        return $out;
    }

    /**
     * @param array<int, array<string, mixed>> $attachments
     */
    private static function buildEnsinoMedioSsr(array $attachments): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $out = '<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">';
        $out .= '<h1>Materiais Gratuitos do Ensino Médio em PDF — Prof. Me. Richard</h1>';
        $out .= '<p>Listas de exercícios e resumos teóricos de Matemática, Física e Estudos Avançados para o 1º, 2º e 3º ano.</p><ul>';
        foreach ($attachments as $a) {
            $serie = !empty($a['categoria_serie']) ? $a['categoria_serie'] . 'º Ano' : '';
            $out .= '<li><a href="/materiais/' . rawurlencode((string)$a['slug']) . '">'
                . $esc((string)$a['nome']) . ' (' . $esc((string)($a['categoria_nome'] ?? '') . ' ' . $serie) . ')</a></li>';
        }
        $out .= '</ul></main>';
        return $out;
    }

    private static function buildSimpleSsr(string $heading, string $text): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        return '<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">'
            . '<h1>' . $esc($heading) . '</h1><p>' . $esc($text) . '</p></main>';
    }

    private static function truncate(string $text, int $max): string
    {
        $clean = trim(preg_replace('/\s+/u', ' ', strip_tags($text)) ?: $text);
        if (mb_strlen($clean) <= $max) {
            return $clean;
        }
        return rtrim(mb_substr($clean, 0, $max - 1)) . '…';
    }

    /**
     * @param array{
     *   title: string,
     *   description: string,
     *   canonical: string|null,
     *   robots: string,
     *   ogType: string,
     *   ogImage: string|null,
     *   jsonLd: array<string, mixed>|null
     * } $meta
     * @param array<string, string> $settings
     */
    private static function buildMetaBlock(array $meta, array $settings): string
    {
        $esc = static fn (string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $lines   = [];
        $lines[] = '<title>' . $esc($meta['title']) . '</title>';
        $lines[] = '<meta name="description" content="' . $esc($meta['description']) . '" />';
        $lines[] = '<meta name="robots" content="' . $esc($meta['robots']) . '" />';

        // Verificação Google Search Console e Bing Webmaster (editáveis no Admin > Configurações)
        $gsc = trim((string)($settings['seo_gsc_verification'] ?? ''));
        if ($gsc !== '') {
            $lines[] = '<meta name="google-site-verification" content="' . $esc($gsc) . '" />';
        }
        $bing = trim((string)($settings['seo_bing_verification'] ?? ''));
        if ($bing !== '') {
            $lines[] = '<meta name="msvalidate.01" content="' . $esc($bing) . '" />';
        }

        if ($meta['canonical']) {
            $lines[] = '<link rel="canonical" href="' . $esc($meta['canonical']) . '" />';
            $lines[] = '<meta property="og:url" content="' . $esc($meta['canonical']) . '" />';
        }

        $lines[] = '<meta property="og:site_name" content="Portal Prof. Richard" />';
        $lines[] = '<meta property="og:locale" content="pt_BR" />';
        $lines[] = '<meta property="og:type" content="' . $esc($meta['ogType']) . '" />';
        $lines[] = '<meta property="og:title" content="' . $esc($meta['title']) . '" />';
        $lines[] = '<meta property="og:description" content="' . $esc($meta['description']) . '" />';

        $twitterCard = $meta['ogImage'] ? 'summary_large_image' : 'summary';
        $lines[]     = '<meta name="twitter:card" content="' . $twitterCard . '" />';
        $lines[]     = '<meta name="twitter:title" content="' . $esc($meta['title']) . '" />';
        $lines[]     = '<meta name="twitter:description" content="' . $esc($meta['description']) . '" />';

        if ($meta['ogImage']) {
            $lines[] = '<meta property="og:image" content="' . $esc($meta['ogImage']) . '" />';
            $lines[] = '<meta name="twitter:image" content="' . $esc($meta['ogImage']) . '" />';
        }

        if ($meta['jsonLd'] !== null) {
            $json = json_encode($meta['jsonLd'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($json !== false) {
                $lines[] = '<script id="portal-jsonld" type="application/ld+json">' . $json . '</script>';
            }
        }

        // Analytics externo opcional (apenas se configurado pelo dono no Admin)
        $gaId = trim((string)($settings['seo_analytics_id'] ?? ''));
        if ($gaId !== '' && preg_match('/^G-[A-Z0-9]{6,20}$/', $gaId)) {
            $lines[] = '<script async src="https://www.googletagmanager.com/gtag/js?id=' . $esc($gaId) . '"></script>';
            $lines[] = '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","' . $esc($gaId) . '");</script>';
        }

        return implode("\n  ", $lines);
    }

    private static function injectIntoTemplate(string $html, string $metaBlock, string $ssrBody): string
    {
        // Remove qualquer title/description/canonical/robots/OG/JSON-LD estático para evitar duplicação
        $patterns = [
            '/<title>.*?<\/title>\s*/is',
            '/<meta\s+name=["\'](?:description|robots|twitter:[^"\']+)["\'][^>]*>\s*/i',
            '/<meta\s+property=["\']og:[^"\']+["\'][^>]*>\s*/i',
            '/<link\s+rel=["\']canonical["\'][^>]*>\s*/i',
            '/<script\s+id=["\']portal-jsonld["\'][^>]*>.*?<\/script>\s*/is',
        ];
        $cleaned = $html;
        foreach ($patterns as $rx) {
            $cleaned = preg_replace($rx, '', $cleaned) ?? $cleaned;
        }

        if (str_contains($cleaned, '</head>')) {
            $cleaned = str_replace('</head>', '  ' . $metaBlock . "\n</head>", $cleaned);
        }

        if ($ssrBody !== '' && str_contains($cleaned, '<div id="root"></div>')) {
            $noscript = '<noscript><div style="background:#152946;color:#FAF6EE;padding:12px 20px;font-family:system-ui,sans-serif;font-size:14px">Portal Prof. Richard — Ative o JavaScript para a experiência interativa completa ou navegue pelos links abaixo.</div></noscript>';
            $cleaned = str_replace(
                '<div id="root"></div>',
                $noscript . '<div id="root">' . $ssrBody . '</div>',
                $cleaned
            );
        }

        return $cleaned;
    }
}
