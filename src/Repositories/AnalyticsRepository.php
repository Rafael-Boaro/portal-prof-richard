<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class AnalyticsRepository
{
    private const DEDUPE_MINUTES          = 30;
    private const MAX_PAGEVIEWS_PER_DAY   = 60;
    private const MAX_BOOK_OPENS_PER_DAY  = 30;
    private const RAW_RETENTION_MONTHS    = 14;
    private const DASHBOARD_CACHE_SECONDS = 300; // 5 minutos

    private const BOT_PATTERNS = [
        'bot', 'crawler', 'spider', 'slurp', 'bingpreview', 'facebookexternalhit',
        'whatsapp', 'telegrambot', 'twitterbot', 'linkedinbot', 'discordbot',
        'lighthouse', 'pagespeed', 'gtmetrix', 'pingdom', 'uptimerobot',
        'headless', 'phantomjs', 'puppeteer', 'playwright', 'selenium',
        'curl/', 'wget/', 'python-requests', 'python-urllib', 'httpx', 'aiohttp',
        'scrapy', 'go-http-client', 'java/', 'libwww', 'okhttp', 'axios/',
        'googleother', 'google-inspectiontool', 'apis-google', 'adsbot',
        'yandex', 'baiduspider', 'duckduckbot', 'semrush', 'ahrefs',
        'mj12bot', 'dotbot', 'bytespider', 'gptbot', 'claudebot', 'ccbot',
        'applebot', 'petalbot', 'sogou', 'exabot', 'ia_archiver',
    ];

    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * Gera identificador diário anônimo sem cookies:
     * HMAC-SHA256(ip + user_agent + YYYY-MM-DD, APP_SECRET).
     * Se APP_SECRET estiver vazio, desativa a coleta e registra aviso no log.
     */
    public static function dailyVisitorHash(string $ip, string $userAgent, ?string $day = null): ?string
    {
        $secret = defined('APP_SECRET') ? trim((string)APP_SECRET) : '';
        if ($secret === '') {
            error_log('[Analytics] APP_SECRET vazio — coleta de visitas/eventos desativada por segurança LGPD.');
            return null;
        }

        $date = $day ?: date('Y-m-d');
        $data = trim($ip) . '|' . trim($userAgent) . '|' . $date;
        return hash_hmac('sha256', $data, $secret);
    }

    /**
     * Detecta robôs, headless browsers, sinais de automação ou pré-carregamentos.
     */
    public static function isBotOrPrefetch(string $userAgent, bool $webdriver = false): bool
    {
        if ($webdriver) {
            return true;
        }

        $ua = strtolower(trim($userAgent));
        if ($ua === '' || strlen($ua) < 12) {
            return true;
        }

        foreach (self::BOT_PATTERNS as $pattern) {
            if (str_contains($ua, $pattern)) {
                return true;
            }
        }

        $purpose    = strtolower((string)($_SERVER['HTTP_PURPOSE'] ?? ''));
        $secPurpose = strtolower((string)($_SERVER['HTTP_SEC_PURPOSE'] ?? ''));
        $xPurpose   = strtolower((string)($_SERVER['HTTP_X_PURPOSE'] ?? ''));
        $xMoz       = strtolower((string)($_SERVER['HTTP_X_MOZ'] ?? ''));

        foreach ([$purpose, $secPurpose, $xPurpose, $xMoz] as $hdr) {
            if (
                $hdr !== '' && (
                    str_contains($hdr, 'prefetch')
                    || str_contains($hdr, 'prerender')
                    || str_contains($hdr, 'preview')
                )
            ) {
                return true;
            }
        }

        return false;
    }

    /**
     * Valida cabeçalho Origin (quando presente) para evitar envios cross-site forjados.
     */
    public static function isValidOrigin(): bool
    {
        $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
        if ($origin === '') {
            return true;
        }

        $parsedOrigin = parse_url($origin);
        if (!is_array($parsedOrigin) || empty($parsedOrigin['host'])) {
            return false;
        }
        $originHost = strtolower((string)$parsedOrigin['host']);

        $allowedHosts = [];
        $httpHost     = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
        if ($httpHost !== '') {
            $allowedHosts[] = preg_replace('/:\d+$/', '', $httpHost);
        }
        if (defined('APP_URL') && APP_URL !== '') {
            $appHost = parse_url(APP_URL, PHP_URL_HOST);
            if (is_string($appHost) && $appHost !== '') {
                $allowedHosts[] = strtolower($appHost);
                $allowedHosts[] = preg_replace('/^www\./', '', strtolower($appHost));
            }
        }
        $allowedHosts[] = 'localhost';
        $allowedHosts[] = '127.0.0.1';

        return in_array($originHost, array_filter($allowedHosts), true);
    }

    /**
     * Whitelist de rotas públicas válidas (exclui ADMIN_PATH e rotas 404).
     */
    public static function normalizeAllowedPath(string $rawPath): ?string
    {
        $path = trim(explode('?', $rawPath, 2)[0]);
        if ($path === '' || !str_starts_with($path, '/')) {
            return null;
        }
        if ($path !== '/') {
            $path = rtrim($path, '/');
        }
        if (strlen($path) > 180) {
            return null;
        }

        $adminPrefix = '/' . (defined('ADMIN_PATH') ? ADMIN_PATH : 'biblioteca');
        if ($path === $adminPrefix || str_starts_with($path, $adminPrefix . '/')) {
            return null;
        }

        $allowedPatterns = [
            '#^/$#',
            '#^/livros$#',
            '#^/livros/[a-z0-9-]+$#',
            '#^/livros/tema/[a-z0-9-]+$#',
            '#^/ensino-medio$#',
            '#^/materiais/[a-z0-9-]+$#',
            '#^/curiosidades$#',
            '#^/sobre$#',
            '#^/contato$#',
            '#^/busca$#',
            '#^/privacidade$#',
        ];

        foreach ($allowedPatterns as $rx) {
            if (preg_match($rx, $path)) {
                return $path;
            }
        }

        return null;
    }

    public static function classifyReferrer(?string $referrer): string
    {
        if ($referrer === null || trim($referrer) === '') {
            return 'direto';
        }

        $host = parse_url(trim($referrer), PHP_URL_HOST);
        if (!is_string($host) || $host === '') {
            return 'direto';
        }
        $host = strtolower(preg_replace('/^www\./', '', $host));

        // Ignora tráfego interno do próprio domínio
        $currentHost = strtolower(preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? '')));
        $currentHost = preg_replace('/^www\./', '', $currentHost);
        if ($host === $currentHost || $host === 'localhost' || $host === '127.0.0.1') {
            return 'direto';
        }
        if (defined('APP_URL') && APP_URL !== '') {
            $appHost = strtolower(preg_replace('/^www\./', '', (string)parse_url(APP_URL, PHP_URL_HOST)));
            if ($appHost !== '' && $host === $appHost) {
                return 'direto';
            }
        }

        if (str_contains($host, 'google.')) {
            return 'Google';
        }
        if (str_contains($host, 'bing.com') || str_contains($host, 'msn.com')) {
            return 'Bing';
        }
        if (str_contains($host, 'whatsapp.com') || str_contains($host, 'wa.me')) {
            return 'WhatsApp';
        }
        if (str_contains($host, 'instagram.com') || $host === 'l.instagram.com') {
            return 'Instagram';
        }
        if (str_contains($host, 'facebook.com') || str_contains($host, 'fb.com') || $host === 'm.facebook.com' || $host === 'l.facebook.com') {
            return 'Facebook';
        }
        if (str_contains($host, 'youtube.com') || $host === 'youtu.be') {
            return 'YouTube';
        }

        return 'Outros sites';
    }

    public static function detectDevice(string $userAgent): string
    {
        $ua = strtolower($userAgent);
        if (
            str_contains($ua, 'ipad')
            || str_contains($ua, 'tablet')
            || (str_contains($ua, 'android') && !str_contains($ua, 'mobile'))
        ) {
            return 'tablet';
        }
        if (
            str_contains($ua, 'mobile')
            || str_contains($ua, 'iphone')
            || str_contains($ua, 'ipod')
            || str_contains($ua, 'android')
            || str_contains($ua, 'windows phone')
        ) {
            return 'mobile';
        }
        return 'desktop';
    }

    /**
     * Registra uma visita de página (com dedupe de 30 min e rate limit diário por hash).
     *
     * @return array{recorded: bool, reason?: string}
     */
    public function recordVisit(
        string $path,
        string $visitorHash,
        string $source,
        string $deviceType
    ): array {
        $today = date('Y-m-d');
        $now   = date('Y-m-d H:i:s');

        // Rate limit diário por hash
        $hitsRow = $this->db->fetchOne(
            "SELECT COALESCE(SUM(hits_today), 0) AS total
             FROM analytics_page_dedupe
             WHERE visitor_hash = :hash
               AND last_seen_at >= :startOfDay",
            [
                ':hash'       => $visitorHash,
                ':startOfDay' => $today . ' 00:00:00',
            ]
        );
        if ((int)($hitsRow['total'] ?? 0) >= self::MAX_PAGEVIEWS_PER_DAY) {
            return ['recorded' => false, 'reason' => 'rate_limited'];
        }

        // Deduplicação: mesma página pelo mesmo visitante em 30 min
        $existingDedupe = $this->db->fetchOne(
            "SELECT last_seen_at, hits_today
             FROM analytics_page_dedupe
             WHERE visitor_hash = :hash AND rota = :rota
             LIMIT 1",
            [':hash' => $visitorHash, ':rota' => $path]
        );

        $isNewVisitorForPageToday = true;
        if (is_array($existingDedupe) && !empty($existingDedupe['last_seen_at'])) {
            $lastTs = strtotime((string)$existingDedupe['last_seen_at']);
            if ($lastTs !== false && date('Y-m-d', $lastTs) === $today) {
                $isNewVisitorForPageToday = false;
                if ((time() - $lastTs) < (self::DEDUPE_MINUTES * 60)) {
                    return ['recorded' => false, 'reason' => 'deduped'];
                }
            }
        }

        $this->db->query(
            "INSERT INTO analytics_page_dedupe (visitor_hash, rota, hits_today, last_seen_at)
             VALUES (:hash, :rota, 1, :now1)
             ON DUPLICATE KEY UPDATE
               hits_today = IF(DATE(last_seen_at) = :today, hits_today + 1, 1),
               last_seen_at = :now2",
            [
                ':hash'  => $visitorHash,
                ':rota'  => $path,
                ':now1'  => $now,
                ':today' => $today,
                ':now2'  => $now,
            ]
        );

        // Registra visitante único do dia
        $stmtVis = $this->db->query(
            "INSERT IGNORE INTO analytics_daily_visitors
                (dia, visitor_hash, first_path, referrer_source, device_type, saw_book, clicked_store, created_at)
             VALUES (:dia, :hash, :path, :src, :dev, 0, 0, :now)",
            [
                ':dia'  => $today,
                ':hash' => $visitorHash,
                ':path' => $path,
                ':src'  => $source,
                ':dev'  => $deviceType,
                ':now'  => $now,
            ]
        );
        $isNewVisitorToday = $stmtVis->rowCount() > 0;

        // Atualiza agregado diário geral
        $this->db->query(
            "INSERT INTO analytics_daily_summary (dia, visitors, pageviews)
             VALUES (:dia, :vis1, 1)
             ON DUPLICATE KEY UPDATE
               visitors = visitors + :vis2,
               pageviews = pageviews + 1",
            [
                ':dia'  => $today,
                ':vis1' => $isNewVisitorToday ? 1 : 0,
                ':vis2' => $isNewVisitorToday ? 1 : 0,
            ]
        );

        // Atualiza páginas mais vistas
        $this->db->query(
            "INSERT INTO analytics_daily_pages (dia, rota, views, unique_visitors)
             VALUES (:dia, :rota, 1, 1)
             ON DUPLICATE KEY UPDATE
               views = views + 1,
               unique_visitors = unique_visitors + :uniq",
            [
                ':dia'  => $today,
                ':rota' => $path,
                ':uniq' => $isNewVisitorForPageToday ? 1 : 0,
            ]
        );

        if ($isNewVisitorToday) {
            $this->db->query(
                "INSERT INTO analytics_daily_sources (dia, source, visitors)
                 VALUES (:dia, :src, 1)
                 ON DUPLICATE KEY UPDATE visitors = visitors + 1",
                [':dia' => $today, ':src' => $source]
            );
            $this->db->query(
                "INSERT INTO analytics_daily_devices (dia, device_type, visitors)
                 VALUES (:dia, :dev, 1)
                 ON DUPLICATE KEY UPDATE visitors = visitors + 1",
                [':dia' => $today, ':dev' => $deviceType]
            );
        }

        // Limpeza preguiçosa eventual (~1% das requisições)
        if (random_int(1, 100) === 1) {
            $this->purgeOldRawData(self::RAW_RETENTION_MONTHS);
        }

        return ['recorded' => true];
    }

    /**
     * Registra abertura de livro (clique no card/modal ou acesso a /livros/{slug}).
     *
     * @return array{recorded: bool, reason?: string}
     */
    public function recordBookOpen(
        int $postId,
        ?string $origem,
        string $visitorHash,
        string $source,
        string $deviceType
    ): array {
        $today = date('Y-m-d');
        $now   = date('Y-m-d H:i:s');

        // Rate limit diário por hash
        $countDay = (int)($this->db->fetchOne(
            "SELECT COUNT(*) AS total
             FROM analytics_book_events
             WHERE visitor_hash = :hash
               AND created_at >= :startOfDay",
            [':hash' => $visitorHash, ':startOfDay' => $today . ' 00:00:00']
        )['total'] ?? 0);

        if ($countDay >= self::MAX_BOOK_OPENS_PER_DAY) {
            return ['recorded' => false, 'reason' => 'rate_limited'];
        }

        // Deduplicação de 30 min para o mesmo livro pelo mesmo visitante
        $dedupSince = date('Y-m-d H:i:s', time() - (self::DEDUPE_MINUTES * 60));
        $dup        = $this->db->fetchOne(
            "SELECT id
             FROM analytics_book_events
             WHERE visitor_hash = :hash
               AND post_id = :postId
               AND created_at >= :since
             LIMIT 1",
            [
                ':hash'   => $visitorHash,
                ':postId' => $postId,
                ':since'  => $dedupSince,
            ]
        );
        if (is_array($dup)) {
            return ['recorded' => false, 'reason' => 'deduped'];
        }

        $cleanOrigem = $origem !== null && trim($origem) !== ''
            ? mb_substr(trim($origem), 0, 60)
            : null;

        $this->db->query(
            "INSERT INTO analytics_book_events (post_id, tipo, origem, visitor_hash, created_at)
             VALUES (:postId, 'abrir', :origem, :hash, :now)",
            [
                ':postId' => $postId,
                ':origem' => $cleanOrigem,
                ':hash'   => $visitorHash,
                ':now'    => $now,
            ]
        );

        $this->db->query(
            "INSERT INTO analytics_daily_books (dia, post_id, opens, store_clicks)
             VALUES (:dia, :postId, 1, 0)
             ON DUPLICATE KEY UPDATE opens = opens + 1",
            [':dia' => $today, ':postId' => $postId]
        );

        // Garante presença do visitante do dia para o funil
        $stmtVis = $this->db->query(
            "INSERT IGNORE INTO analytics_daily_visitors
                (dia, visitor_hash, first_path, referrer_source, device_type, saw_book, clicked_store, created_at)
             VALUES (:dia, :hash, '/livros', :src, :dev, 0, 0, :now)",
            [
                ':dia'  => $today,
                ':hash' => $visitorHash,
                ':src'  => $source,
                ':dev'  => $deviceType,
                ':now'  => $now,
            ]
        );
        $isNewVis = $stmtVis->rowCount() > 0;

        $stmtFunnel = $this->db->query(
            "UPDATE analytics_daily_visitors
             SET saw_book = 1
             WHERE dia = :dia AND visitor_hash = :hash AND saw_book = 0",
            [':dia' => $today, ':hash' => $visitorHash]
        );
        $markedSawBook = $stmtFunnel->rowCount() > 0;

        $this->db->query(
            "INSERT INTO analytics_daily_summary (dia, visitors, book_opens, funnel_saw_book)
             VALUES (:dia, :vis1, 1, :saw1)
             ON DUPLICATE KEY UPDATE
               visitors = visitors + :vis2,
               book_opens = book_opens + 1,
               funnel_saw_book = funnel_saw_book + :saw2",
            [
                ':dia'  => $today,
                ':vis1' => $isNewVis ? 1 : 0,
                ':vis2' => $isNewVis ? 1 : 0,
                ':saw1' => $markedSawBook ? 1 : 0,
                ':saw2' => $markedSawBook ? 1 : 0,
            ]
        );

        return ['recorded' => true];
    }

    /**
     * Sincroniza clique em loja (cliques_compra) com os agregados diários e o funil.
     */
    public function syncStoreClick(int $postId, ?string $visitorHash): void
    {
        $today = date('Y-m-d');

        $this->db->query(
            "INSERT INTO analytics_daily_books (dia, post_id, opens, store_clicks)
             VALUES (:dia, :postId, 0, 1)
             ON DUPLICATE KEY UPDATE store_clicks = store_clicks + 1",
            [':dia' => $today, ':postId' => $postId]
        );

        $markedClicked = false;
        $markedSaw     = false;
        if ($visitorHash !== null) {
            $stmtSaw = $this->db->query(
                "UPDATE analytics_daily_visitors
                 SET saw_book = 1
                 WHERE dia = :dia AND visitor_hash = :hash AND saw_book = 0",
                [':dia' => $today, ':hash' => $visitorHash]
            );
            $markedSaw = $stmtSaw->rowCount() > 0;

            $stmtClick = $this->db->query(
                "UPDATE analytics_daily_visitors
                 SET clicked_store = 1
                 WHERE dia = :dia AND visitor_hash = :hash AND clicked_store = 0",
                [':dia' => $today, ':hash' => $visitorHash]
            );
            $markedClicked = $stmtClick->rowCount() > 0;
        }

        $this->db->query(
            "INSERT INTO analytics_daily_summary (dia, store_clicks, funnel_saw_book, funnel_clicked_store)
             VALUES (:dia, 1, :saw1, :clk1)
             ON DUPLICATE KEY UPDATE
               store_clicks = store_clicks + 1,
               funnel_saw_book = funnel_saw_book + :saw2,
               funnel_clicked_store = funnel_clicked_store + :clk2",
            [
                ':dia'  => $today,
                ':saw1' => $markedSaw ? 1 : 0,
                ':saw2' => $markedSaw ? 1 : 0,
                ':clk1' => $markedClicked ? 1 : 0,
                ':clk2' => $markedClicked ? 1 : 0,
            ]
        );
    }

    /**
     * Expurga dados brutos com mais de 14 meses (preserva todos os agregados diários).
     *
     * @return array{dedupe_deleted: int, visitors_deleted: int, events_deleted: int, clicks_deleted: int}
     */
    public function purgeOldRawData(int $months = self::RAW_RETENTION_MONTHS): array
    {
        $months     = max(1, min(24, $months));
        $cutoffRaw  = date('Y-m-d H:i:s', strtotime("-{$months} months"));
        $cutoffDay  = date('Y-m-d', strtotime("-{$months} months"));
        $cutoff24h  = date('Y-m-d H:i:s', time() - 86400);

        $d1 = $this->db->query(
            'DELETE FROM analytics_page_dedupe WHERE last_seen_at < :cutoff',
            [':cutoff' => $cutoff24h]
        )->rowCount();

        $d2 = $this->db->query(
            'DELETE FROM analytics_daily_visitors WHERE dia < :cutoff',
            [':cutoff' => $cutoffDay]
        )->rowCount();

        $d3 = $this->db->query(
            'DELETE FROM analytics_book_events WHERE created_at < :cutoff',
            [':cutoff' => $cutoffRaw]
        )->rowCount();

        $d4 = $this->db->query(
            'DELETE FROM cliques_compra WHERE created_at < :cutoff',
            [':cutoff' => $cutoffRaw]
        )->rowCount();

        return [
            'dedupe_deleted'   => $d1,
            'visitors_deleted' => $d2,
            'events_deleted'   => $d3,
            'clicks_deleted'   => $d4,
        ];
    }

    /**
     * Relatório completo do painel com cache em arquivo (TTL 5 min).
     *
     * @return array<string, mixed>
     */
    public function getDashboardReport(int $days = 30, bool $bypassCache = false): array
    {
        if (!in_array($days, [1, 7, 30, 90], true)) {
            $days = 30;
        }

        $cacheFile = (defined('CACHE_PATH') ? CACHE_PATH : sys_get_temp_dir())
            . "/dashboard_analytics_{$days}d.json";

        if (!$bypassCache && is_file($cacheFile)) {
            $mtime = filemtime($cacheFile);
            if ($mtime !== false && (time() - $mtime) < self::DASHBOARD_CACHE_SECONDS) {
                $cached = json_decode((string)file_get_contents($cacheFile), true);
                if (is_array($cached)) {
                    $cached['from_cache'] = true;
                    return $cached;
                }
            }
        }

        $today    = date('Y-m-d');
        $startCur = $days === 1 ? $today : date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
        $endPrev  = date('Y-m-d', strtotime($startCur . ' -1 day'));
        $startPrev = $days === 1
            ? $endPrev
            : date('Y-m-d', strtotime($endPrev . ' -' . ($days - 1) . ' days'));

        // Totais rápidos (hoje, 7d, 30d, acumulado)
        $hojeRow = $this->sumSummary($today, $today);
        $d7Row   = $this->sumSummary(date('Y-m-d', strtotime('-6 days')), $today);
        $d30Row  = $this->sumSummary(date('Y-m-d', strtotime('-29 days')), $today);
        $allRow  = $this->sumSummary('2000-01-01', $today);

        $curRow  = $this->sumSummary($startCur, $today);
        $prevRow = $this->sumSummary($startPrev, $endPrev);

        // Fallback para cliques_compra antigos anteriores à migração 016
        $clicksCurDb  = $this->countLegacyStoreClicks($startCur, $today);
        $clicksPrevDb = $this->countLegacyStoreClicks($startPrev, $endPrev);

        $storeClicksCur  = max($curRow['store_clicks'], $clicksCurDb);
        $storeClicksPrev = max($prevRow['store_clicks'], $clicksPrevDb);

        $convCur  = $curRow['book_opens'] > 0
            ? round(($storeClicksCur / $curRow['book_opens']) * 100, 1)
            : 0.0;
        $convPrev = $prevRow['book_opens'] > 0
            ? round(($storeClicksPrev / $prevRow['book_opens']) * 100, 1)
            : 0.0;

        // Série diária completa (sem lacunas)
        $seriesRows = $this->db->fetchAll(
            "SELECT dia, visitors, pageviews, book_opens, store_clicks
             FROM analytics_daily_summary
             WHERE dia BETWEEN :s AND :e
             ORDER BY dia ASC",
            [':s' => $startCur, ':e' => $today]
        );
        $seriesMap = [];
        foreach ($seriesRows as $r) {
            $seriesMap[(string)$r['dia']] = [
                'dia'          => (string)$r['dia'],
                'visitors'     => (int)$r['visitors'],
                'pageviews'    => (int)$r['pageviews'],
                'book_opens'   => (int)$r['book_opens'],
                'store_clicks' => (int)$r['store_clicks'],
            ];
        }

        $serieDiaria = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = date('Y-m-d', strtotime("-{$i} days"));
            $serieDiaria[] = $seriesMap[$d] ?? [
                'dia'          => $d,
                'visitors'     => 0,
                'pageviews'    => 0,
                'book_opens'   => 0,
                'store_clicks' => 0,
            ];
        }

        // Tabela por Livro (aberturas + cliques em lojas + taxa de conversão)
        $booksSql = "SELECT p.id AS post_id,
                            p.titulo,
                            p.slug,
                            p.imagem,
                            COALESCE(adb.opens, 0) AS aberturas,
                            GREATEST(COALESCE(adb.store_clicks, 0), COALESCE(cc.cliques, 0)) AS cliques
                     FROM posts p
                     JOIN categories c ON c.id = p.category_id AND c.slug = 'livros'
                     LEFT JOIN (
                       SELECT post_id, SUM(opens) AS opens, SUM(store_clicks) AS store_clicks
                       FROM analytics_daily_books
                       WHERE dia BETWEEN :s1 AND :e1
                       GROUP BY post_id
                     ) adb ON adb.post_id = p.id
                     LEFT JOIN (
                       SELECT post_id, COUNT(*) AS cliques
                       FROM cliques_compra
                       WHERE created_at >= :dtStart AND created_at <= :dtEnd
                       GROUP BY post_id
                     ) cc ON cc.post_id = p.id
                     WHERE p.status = 'publicado'
                     ORDER BY cliques DESC, aberturas DESC, p.ordem ASC";
        $bookRows = $this->db->fetchAll($booksSql, [
            ':s1'      => $startCur,
            ':e1'      => $today,
            ':dtStart' => $startCur . ' 00:00:00',
            ':dtEnd'   => $today . ' 23:59:59',
        ]);

        $livrosStats = [];
        foreach ($bookRows as $r) {
            $opens  = (int)$r['aberturas'];
            $clicks = (int)$r['cliques'];
            $livrosStats[] = [
                'post_id'        => (int)$r['post_id'],
                'titulo'         => (string)$r['titulo'],
                'slug'           => (string)$r['slug'],
                'imagem_url'     => PostRepository::normalizeImageUrl($r['imagem'] ?? null),
                'aberturas'      => $opens,
                'cliques'        => $clicks,
                'taxa_conversao' => $opens > 0 ? round(($clicks / $opens) * 100, 1) : 0.0,
            ];
        }

        // Páginas mais vistas
        $pageRows = $this->db->fetchAll(
            "SELECT rota, SUM(views) AS views, SUM(unique_visitors) AS unique_visitors
             FROM analytics_daily_pages
             WHERE dia BETWEEN :s AND :e
             GROUP BY rota
             ORDER BY views DESC, rota ASC
             LIMIT 15",
            [':s' => $startCur, ':e' => $today]
        );
        $paginas = array_map(static fn (array $r): array => [
            'rota'            => (string)$r['rota'],
            'views'           => (int)$r['views'],
            'unique_visitors' => (int)$r['unique_visitors'],
        ], $pageRows);

        // Origens de tráfego
        $sourceRows = $this->db->fetchAll(
            "SELECT source, SUM(visitors) AS visitors
             FROM analytics_daily_sources
             WHERE dia BETWEEN :s AND :e
             GROUP BY source
             ORDER BY visitors DESC, source ASC",
            [':s' => $startCur, ':e' => $today]
        );
        $origens = array_map(static fn (array $r): array => [
            'source'   => (string)$r['source'],
            'visitors' => (int)$r['visitors'],
        ], $sourceRows);

        // Dispositivos
        $deviceRows = $this->db->fetchAll(
            "SELECT device_type, SUM(visitors) AS visitors
             FROM analytics_daily_devices
             WHERE dia BETWEEN :s AND :e
             GROUP BY device_type
             ORDER BY visitors DESC",
            [':s' => $startCur, ':e' => $today]
        );
        $dispositivos = array_map(static fn (array $r): array => [
            'device_type' => (string)$r['device_type'],
            'visitors'    => (int)$r['visitors'],
        ], $deviceRows);

        $report = [
            'dias'         => $days,
            'periodo'      => ['inicio' => $startCur, 'fim' => $today],
            'from_cache'   => false,
            'gerado_em'    => date('Y-m-d H:i:s'),
            'resumo'       => [
                'visitantes_hoje'        => $hojeRow['visitors'],
                'visitantes_7d'          => $d7Row['visitors'],
                'visitantes_30d'         => $d30Row['visitors'],
                'visitantes_acumulado'   => $allRow['visitors'],
                'visitantes_periodo'     => $curRow['visitors'],
                'variacao_visitantes'    => self::calcPctDelta($curRow['visitors'], $prevRow['visitors']),
                'pageviews_periodo'      => $curRow['pageviews'],
                'variacao_pageviews'     => self::calcPctDelta($curRow['pageviews'], $prevRow['pageviews']),
                'aberturas_periodo'      => $curRow['book_opens'],
                'variacao_aberturas'     => self::calcPctDelta($curRow['book_opens'], $prevRow['book_opens']),
                'cliques_lojas_periodo'  => $storeClicksCur,
                'variacao_cliques'       => self::calcPctDelta($storeClicksCur, $storeClicksPrev),
                'taxa_conversao_pct'     => $convCur,
                'variacao_conversao_pp'  => round($convCur - $convPrev, 1),
            ],
            'funil'        => [
                'visitantes'     => $curRow['visitors'],
                'viram_livro'    => $curRow['funnel_saw_book'],
                'clicaram_loja'  => $curRow['funnel_clicked_store'],
            ],
            'serie_diaria' => $serieDiaria,
            'livros'       => $livrosStats,
            'paginas'      => $paginas,
            'origens'      => $origens,
            'dispositivos' => $dispositivos,
        ];

        @file_put_contents(
            $cacheFile,
            json_encode($report, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );

        return $report;
    }

    /**
     * @return array{visitors: int, pageviews: int, book_opens: int, store_clicks: int, funnel_saw_book: int, funnel_clicked_store: int}
     */
    private function sumSummary(string $startDay, string $endDay): array
    {
        $row = $this->db->fetchOne(
            "SELECT COALESCE(SUM(visitors), 0) AS visitors,
                    COALESCE(SUM(pageviews), 0) AS pageviews,
                    COALESCE(SUM(book_opens), 0) AS book_opens,
                    COALESCE(SUM(store_clicks), 0) AS store_clicks,
                    COALESCE(SUM(funnel_saw_book), 0) AS funnel_saw_book,
                    COALESCE(SUM(funnel_clicked_store), 0) AS funnel_clicked_store
             FROM analytics_daily_summary
             WHERE dia BETWEEN :s AND :e",
            [':s' => $startDay, ':e' => $endDay]
        );

        return [
            'visitors'             => (int)($row['visitors'] ?? 0),
            'pageviews'            => (int)($row['pageviews'] ?? 0),
            'book_opens'           => (int)($row['book_opens'] ?? 0),
            'store_clicks'         => (int)($row['store_clicks'] ?? 0),
            'funnel_saw_book'      => (int)($row['funnel_saw_book'] ?? 0),
            'funnel_clicked_store' => (int)($row['funnel_clicked_store'] ?? 0),
        ];
    }

    private function countLegacyStoreClicks(string $startDay, string $endDay): int
    {
        $row = $this->db->fetchOne(
            "SELECT COUNT(*) AS total
             FROM cliques_compra
             WHERE created_at >= :s AND created_at <= :e",
            [':s' => $startDay . ' 00:00:00', ':e' => $endDay . ' 23:59:59']
        );
        return (int)($row['total'] ?? 0);
    }

    private static function calcPctDelta(int $current, int $previous): ?float
    {
        if ($previous === 0) {
            return $current > 0 ? 100.0 : 0.0;
        }
        return round((($current - $previous) / $previous) * 100, 1);
    }
}
