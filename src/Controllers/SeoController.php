<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Repositories\AttachmentRepository;
use App\Repositories\PostRepository;
use App\Services\SeoService;

class SeoController
{
    /**
     * Gera /sitemap.xml dinamicamente em PHP com lastmod real, image:image para capas,
     * novas URLs (/materiais/{slug}, /livros/tema/{tag}, /privacidade), ETag e Last-Modified.
     * Nunca expõe ADMIN_PATH.
     */
    public function sitemap(Request $request): void
    {
        $baseUrl  = SeoService::resolveBaseUrl();
        $postRepo = new PostRepository();
        $attRepo  = new AttachmentRepository();

        $appMtime = @filemtime(PUBLIC_PATH . '/index.html') ?: time();
        $fallbackDate = date('Y-m-d', $appMtime);

        $latestPosts   = $this->toIsoDate($postRepo->latestUpdatedAt(null)) ?? $fallbackDate;
        $latestBooks   = $this->toIsoDate($postRepo->latestUpdatedAt('livros')) ?? $latestPosts;
        $latestCurios  = $this->toIsoDate($postRepo->latestUpdatedAt('curiosidades')) ?? $latestPosts;
        $latestAttach  = $this->toIsoDate($attRepo->latestUpdatedAt()) ?? $fallbackDate;
        $latestHome    = max($latestBooks, $latestAttach, $latestPosts);

        /** @var array<int, array{loc: string, lastmod: string, image?: array{loc: string, title: string}}> */
        $urls = [
            ['loc' => $baseUrl . '/',             'lastmod' => $latestHome],
            ['loc' => $baseUrl . '/livros',       'lastmod' => $latestBooks],
            ['loc' => $baseUrl . '/ensino-medio', 'lastmod' => $latestAttach],
            ['loc' => $baseUrl . '/curiosidades', 'lastmod' => $latestCurios],
            ['loc' => $baseUrl . '/sobre',        'lastmod' => $fallbackDate],
            ['loc' => $baseUrl . '/contato',      'lastmod' => $fallbackDate],
            ['loc' => $baseUrl . '/privacidade',  'lastmod' => $fallbackDate],
        ];

        try {
            // Livros (/livros/{slug}) com <image:image> da capa
            $books = $postRepo->byCategory('livros', 100);
            foreach ($books as $book) {
                $slug    = rawurlencode((string)$book['slug']);
                $lastmod = $this->toIsoDate($book['updated_at'] ?? $book['created_at'] ?? null) ?? $latestBooks;
                $entry   = [
                    'loc'     => $baseUrl . '/livros/' . $slug,
                    'lastmod' => $lastmod,
                ];
                if (!empty($book['imagem_url'])) {
                    $entry['image'] = [
                        'loc'   => SeoService::encodePublicAssetUrl($baseUrl, (string)$book['imagem_url']),
                        'title' => (string)$book['titulo'],
                    ];
                }
                $urls[] = $entry;
            }

            // Landing pages por tema (/livros/tema/{tag})
            foreach ($postRepo->allBookTagsWithMeta() as $tag) {
                $urls[] = [
                    'loc'     => $baseUrl . '/livros/tema/' . rawurlencode((string)$tag['slug']),
                    'lastmod' => $this->toIsoDate($tag['last_updated'] ?? null) ?? $latestBooks,
                ];
            }

            // Páginas indexáveis de materiais PDF (/materiais/{slug})
            foreach ($attRepo->allForSitemap() as $att) {
                $urls[] = [
                    'loc'     => $baseUrl . '/materiais/' . rawurlencode((string)$att['slug']),
                    'lastmod' => $this->toIsoDate($att['updated_at'] ?? null) ?? $latestAttach,
                ];
            }
        } catch (\Throwable $e) {
            error_log('[Sitemap] ' . $e->getMessage());
        }

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
        foreach ($urls as $u) {
            $loc = htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "  <url>\n";
            $xml .= "    <loc>{$loc}</loc>\n";
            $xml .= "    <lastmod>{$u['lastmod']}</lastmod>\n";
            if (!empty($u['image'])) {
                $imgLoc   = htmlspecialchars($u['image']['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
                $imgTitle = htmlspecialchars($u['image']['title'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
                $xml .= "    <image:image>\n";
                $xml .= "      <image:loc>{$imgLoc}</image:loc>\n";
                $xml .= "      <image:title>{$imgTitle}</image:title>\n";
                $xml .= "    </image:image>\n";
            }
            $xml .= "  </url>\n";
        }
        $xml .= "</urlset>\n";

        $etag        = '"' . sha1($xml) . '"';
        $lastModTime = strtotime($latestHome . ' 00:00:00') ?: time();
        $lastModHttp = gmdate('D, d M Y H:i:s', $lastModTime) . ' GMT';

        header('Content-Type: application/xml; charset=utf-8');
        header('Cache-Control: public, max-age=3600');
        header('ETag: ' . $etag);
        header('Last-Modified: ' . $lastModHttp);

        $ifNoneMatch = trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));
        if ($ifNoneMatch === $etag) {
            http_response_code(304);
            exit;
        }

        http_response_code(200);
        echo $xml;
        exit;
    }

    /**
     * Gera /robots.txt liberando /api/public/ para renderização pelo Googlebot/Bingbot,
     * bloqueando demais /api/ (incluindo admin) sem revelar ADMIN_PATH.
     */
    public function robots(Request $request): void
    {
        $baseUrl = SeoService::resolveBaseUrl();

        http_response_code(200);
        header('Content-Type: text/plain; charset=utf-8');
        header('Cache-Control: public, max-age=86400');

        echo "User-agent: *\n";
        echo "Allow: /\n";
        echo "Allow: /api/public/\n";
        echo "Disallow: /api/\n";
        echo "\n";
        echo "Sitemap: {$baseUrl}/sitemap.xml\n";
        exit;
    }

    private function toIsoDate(?string $datetime): ?string
    {
        if ($datetime === null || trim($datetime) === '') {
            return null;
        }
        $ts = strtotime($datetime);
        return $ts !== false ? date('Y-m-d', $ts) : null;
    }
}
