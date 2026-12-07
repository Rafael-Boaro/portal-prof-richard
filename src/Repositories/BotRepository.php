<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use App\Services\HtmlSanitizer;

class BotRepository
{
    private const RATE_LIMIT_PER_MINUTE = 20;
    private const RATE_LIMIT_PER_DAY    = 200;
    private const RETENTION_DAYS        = 90;
    private const CATALOG_CACHE_TTL     = 300; // 5 minutos

    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public static function isFeatureEnabled(): bool
    {
        return defined('BOT_ENABLED') && BOT_ENABLED === true;
    }

    /**
     * Retorna configurações ativas do assistente (respeitando BOT_ENABLED e APP_SECRET).
     *
     * @return array{
     *   feature_enabled: bool,
     *   ativo: bool,
     *   nome: string,
     *   saudacao: string,
     *   limiar: float,
     *   app_secret_ok: bool,
     *   chips_iniciais: array<int, array{label: string, mensagem: string, estado?: array<string, mixed>}>
     * }
     */
    public function getConfig(): array
    {
        $featureEnabled = self::isFeatureEnabled();
        $secret         = defined('APP_SECRET') ? trim((string)APP_SECRET) : '';
        $secretOk       = $secret !== '';

        if ($featureEnabled && !$secretOk) {
            error_log('[Bot] APP_SECRET vazio — Assistente desativado por segurança LGPD.');
        }

        $settings = (new SettingRepository())->allAssoc();
        $dbAtivo  = ($settings['bot_ativo'] ?? '1') === '1';
        $nome     = trim((string)($settings['bot_nome'] ?? ''));
        if ($nome === '') {
            $nome = 'Assistente do Prof. Richard';
        }
        $saudacao = trim((string)($settings['bot_saudacao'] ?? ''));
        if ($saudacao === '') {
            $saudacao = 'Olá! Sou o assistente automático do Portal Prof. Richard. Posso ajudar você a encontrar livros autorais, listas de exercícios em PDF, resumos teóricos e páginas do site.';
        }

        $limiar = (float)($settings['bot_limiar'] ?? 0.35);
        if ($limiar < 0.1 || $limiar > 0.9) {
            $limiar = 0.35;
        }

        return [
            'feature_enabled' => $featureEnabled,
            'ativo'           => $featureEnabled && $secretOk && $dbAtivo,
            'db_ativo'        => $dbAtivo,
            'nome'            => $nome,
            'saudacao'        => $saudacao,
            'limiar'          => $limiar,
            'app_secret_ok'   => $secretOk,
            'chips_iniciais'  => [
                ['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?'],
                ['label' => 'Listas e PDFs do Ensino Médio', 'mensagem' => 'Quero listas de exercícios em PDF'],
                ['label' => 'Onde comprar os livros', 'mensagem' => 'Onde comprar os livros do professor?'],
                ['label' => 'Falar com o professor', 'mensagem' => 'Como falar com o professor?'],
            ],
        ];
    }

    /**
     * Identificador diário irreversível (muda a cada dia, sem IP puro, LGPD).
     */
    public static function dailyVisitorHash(string $ip, string $userAgent): ?string
    {
        $secret = defined('APP_SECRET') ? trim((string)APP_SECRET) : '';
        if ($secret === '') {
            error_log('[Bot] APP_SECRET vazio — hash de visitante indisponível.');
            return null;
        }

        $today   = date('Y-m-d');
        $payload = trim($ip) . '|' . mb_substr(trim($userAgent), 0, 200) . '|' . $today;
        return hash_hmac('sha256', $payload, $secret);
    }

    /**
     * Rate limit: 20 mensagens/minuto e 200 mensagens/dia por visitante_hash.
     *
     * @return array{allowed: bool, reason?: string, retry_after?: int}
     */
    public function checkRateLimit(string $visitorHash): array
    {
        $oneMinAgo = date('Y-m-d H:i:s', time() - 60);
        $minRow    = $this->db->fetchOne(
            'SELECT COUNT(*) AS total FROM bot_logs WHERE visitante_hash = :h AND created_at >= :since',
            [':h' => $visitorHash, ':since' => $oneMinAgo]
        );
        if ((int)($minRow['total'] ?? 0) >= self::RATE_LIMIT_PER_MINUTE) {
            return ['allowed' => false, 'reason' => 'minute_limit', 'retry_after' => 60];
        }

        $startOfDay = date('Y-m-d 00:00:00');
        $dayRow     = $this->db->fetchOne(
            'SELECT COUNT(*) AS total FROM bot_logs WHERE visitante_hash = :h AND created_at >= :since',
            [':h' => $visitorHash, ':since' => $startOfDay]
        );
        if ((int)($dayRow['total'] ?? 0) >= self::RATE_LIMIT_PER_DAY) {
            return ['allowed' => false, 'reason' => 'day_limit', 'retry_after' => 3600];
        }

        return ['allowed' => true];
    }

    /**
     * Mascara e-mails, telefones e CPFs antes de registrar em bot_logs (LGPD).
     */
    public static function maskPersonalData(string $text): string
    {
        $clean = strip_tags($text);
        $clean = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $clean) ?? $clean;
        // E-mails
        $clean = preg_replace('/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/iu', '[email]', $clean) ?? $clean;
        // CPF (com ou sem pontuação)
        $clean = preg_replace('/\b\d{3}\.?\d{3}\.?\d{3}\-?\d{2}\b/', '[cpf]', $clean) ?? $clean;
        // Telefones brasileiros (10 ou 11 dígitos, com ou sem +55 / DDD)
        $clean = preg_replace('/(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?(?:9\s*)?\d{4}[\s\-]?\d{4}\b/', '[telefone]', $clean) ?? $clean;
        $clean = trim(preg_replace('/\s+/u', ' ', $clean) ?? $clean);

        return mb_substr($clean, 0, 200);
    }

    /**
     * @param array<int, int> $postIds
     */
    public function recordLog(
        string $visitorHash,
        string $rawQuestion,
        string $intent,
        float $confidence,
        bool $answered,
        array $postIds = []
    ): void {
        $masked = self::maskPersonalData($rawQuestion);
        if ($masked === '') {
            $masked = '[vazio]';
        }

        $idsStr = null;
        if (!empty($postIds)) {
            $unique = array_values(array_unique(array_map('intval', $postIds)));
            $idsStr = mb_substr(implode(',', array_slice($unique, 0, 12)), 0, 255);
        }

        try {
            $this->db->query(
                'INSERT INTO bot_logs (created_at, visitante_hash, pergunta_mascarada, intencao, confianca, respondida, post_ids)
                 VALUES (NOW(), :hash, :pergunta, :intencao, :confianca, :respondida, :postIds)',
                [
                    ':hash'       => $visitorHash,
                    ':pergunta'   => $masked,
                    ':intencao'   => mb_substr($intent, 0, 40),
                    ':confianca'  => round(max(0.0, min(1.0, $confidence)), 3),
                    ':respondida' => $answered ? 1 : 0,
                    ':postIds'    => $idsStr,
                ]
            );
            $this->cleanupOldLogsLazily();
        } catch (\Throwable $e) {
            error_log('[BotLog] ' . $e->getMessage());
        }
    }

    /**
     * Limpeza automática de logs com mais de 90 dias (1x por dia via arquivo de controle).
     */
    public function cleanupOldLogsLazily(): void
    {
        $stampFile = (defined('CACHE_PATH') ? CACHE_PATH : sys_get_temp_dir()) . '/bot_cleanup.stamp';
        $today     = date('Y-m-d');
        if (is_file($stampFile) && trim((string)@file_get_contents($stampFile)) === $today) {
            return;
        }
        @file_put_contents($stampFile, $today);
        $this->purgeOlderThan(self::RETENTION_DAYS);
    }

    public function purgeOlderThan(int $days = self::RETENTION_DAYS): int
    {
        $days   = max(1, $days);
        $cutoff = date('Y-m-d H:i:s', strtotime("-{$days} days"));
        $stmt   = $this->db->query('DELETE FROM bot_logs WHERE created_at < :cutoff', [':cutoff' => $cutoff]);
        return $stmt->rowCount();
    }

    /**
     * Sanitiza link interno permitido (somente caminhos relativos começando com /).
     */
    public static function sanitizeInternalUrl(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }
        $trimmed = trim($url);
        if ($trimmed === '') {
            return null;
        }
        if (!str_starts_with($trimmed, '/') || str_starts_with($trimmed, '//')) {
            return null;
        }
        if (preg_match('/[\r\n\0"\'<>]/', $trimmed)) {
            return null;
        }
        return mb_substr($trimmed, 0, 255);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listActiveFaqs(): array
    {
        try {
            $rows = $this->db->fetchAll(
                'SELECT id, pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem
                 FROM bot_conhecimento
                 WHERE ativo = 1
                 ORDER BY ordem ASC, id ASC'
            );
            return array_map([$this, 'formatFaqRow'], $rows);
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listAllFaqs(): array
    {
        $rows = $this->db->fetchAll(
            'SELECT id, pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem, created_at, updated_at
             FROM bot_conhecimento
             ORDER BY ordem ASC, id ASC'
        );
        return array_map([$this, 'formatFaqRow'], $rows);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findFaqById(int $id): ?array
    {
        $row = $this->db->fetchOne('SELECT * FROM bot_conhecimento WHERE id = :id LIMIT 1', [':id' => $id]);
        return $row ? $this->formatFaqRow($row) : null;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function createFaq(array $data): int
    {
        $this->db->query(
            'INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem, created_at, updated_at)
             VALUES (:pergunta, :resposta, :palavras, :sinonimos, :linkLabel, :linkUrl, :ativo, :ordem, NOW(), NOW())',
            [
                ':pergunta'  => mb_substr(trim((string)($data['pergunta'] ?? '')), 0, 255),
                ':resposta'  => HtmlSanitizer::clean((string)($data['resposta'] ?? '')),
                ':palavras'  => mb_substr(trim((string)($data['palavras_chave'] ?? '')), 0, 500),
                ':sinonimos' => mb_substr(trim((string)($data['sinonimos'] ?? '')), 0, 500),
                ':linkLabel' => ($lbl = trim((string)($data['link_label'] ?? ''))) !== '' ? mb_substr($lbl, 0, 120) : null,
                ':linkUrl'   => self::sanitizeInternalUrl(isset($data['link_url']) ? (string)$data['link_url'] : null),
                ':ativo'     => !empty($data['ativo']) ? 1 : 0,
                ':ordem'     => (int)($data['ordem'] ?? 0),
            ]
        );
        $this->invalidateCatalogCache();
        return (int)$this->db->lastInsertId();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function updateFaq(int $id, array $data): bool
    {
        $stmt = $this->db->query(
            'UPDATE bot_conhecimento
             SET pergunta = :pergunta,
                 resposta = :resposta,
                 palavras_chave = :palavras,
                 sinonimos = :sinonimos,
                 link_label = :linkLabel,
                 link_url = :linkUrl,
                 ativo = :ativo,
                 ordem = :ordem,
                 updated_at = NOW()
             WHERE id = :id',
            [
                ':id'        => $id,
                ':pergunta'  => mb_substr(trim((string)($data['pergunta'] ?? '')), 0, 255),
                ':resposta'  => HtmlSanitizer::clean((string)($data['resposta'] ?? '')),
                ':palavras'  => mb_substr(trim((string)($data['palavras_chave'] ?? '')), 0, 500),
                ':sinonimos' => mb_substr(trim((string)($data['sinonimos'] ?? '')), 0, 500),
                ':linkLabel' => ($lbl = trim((string)($data['link_label'] ?? ''))) !== '' ? mb_substr($lbl, 0, 120) : null,
                ':linkUrl'   => self::sanitizeInternalUrl(isset($data['link_url']) ? (string)$data['link_url'] : null),
                ':ativo'     => !empty($data['ativo']) ? 1 : 0,
                ':ordem'     => (int)($data['ordem'] ?? 0),
            ]
        );
        $this->invalidateCatalogCache();
        return $stmt->rowCount() > 0;
    }

    public function deleteFaq(int $id): bool
    {
        $stmt = $this->db->query('DELETE FROM bot_conhecimento WHERE id = :id', [':id' => $id]);
        $this->invalidateCatalogCache();
        return $stmt->rowCount() > 0;
    }

    /**
     * Busca FULLTEXT na tabela bot_conhecimento (complementa a pontuação de tokens).
     *
     * @return array<int, float> mapa [faq_id => score_fulltext]
     */
    public function searchFaqFulltextScores(string $booleanQuery): array
    {
        if (trim($booleanQuery) === '') {
            return [];
        }
        try {
            $rows = $this->db->fetchAll(
                'SELECT id, MATCH(pergunta, palavras_chave) AGAINST(:q1 IN BOOLEAN MODE) AS score
                 FROM bot_conhecimento
                 WHERE ativo = 1
                   AND MATCH(pergunta, palavras_chave) AGAINST(:q2 IN BOOLEAN MODE)
                 ORDER BY score DESC
                 LIMIT 10',
                [':q1' => $booleanQuery, ':q2' => $booleanQuery]
            );
            $out = [];
            foreach ($rows as $r) {
                $out[(int)$r['id']] = (float)$r['score'];
            }
            return $out;
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Perguntas sem resposta agrupadas por frequência.
     *
     * @return array<int, array{pergunta: string, vezes: int, ultima_vez: string, intencao: string}>
     */
    public function unansweredGrouped(int $days = 30, int $limit = 30): array
    {
        $days  = max(1, min(90, $days));
        $limit = max(1, min(100, $limit));
        $since = date('Y-m-d 00:00:00', strtotime('-' . ($days - 1) . ' days'));

        $rows = $this->db->fetchAll(
            "SELECT pergunta_mascarada AS pergunta,
                    COUNT(*) AS vezes,
                    MAX(created_at) AS ultima_vez,
                    MAX(intencao) AS intencao
             FROM bot_logs
             WHERE respondida = 0
               AND created_at >= :since
               AND pergunta_mascarada <> '[vazio]'
             GROUP BY pergunta_mascarada
             ORDER BY vezes DESC, ultima_vez DESC
             LIMIT {$limit}",
            [':since' => $since]
        );

        return array_map(static fn (array $r): array => [
            'pergunta'   => (string)$r['pergunta'],
            'vezes'      => (int)$r['vezes'],
            'ultima_vez' => (string)$r['ultima_vez'],
            'intencao'   => (string)$r['intencao'],
        ], $rows);
    }

    /**
     * Métricas do Assistente para o painel administrativo.
     *
     * @return array<string, mixed>
     */
    public function metrics(int $days = 30): array
    {
        $days  = max(1, min(90, $days));
        $since = date('Y-m-d 00:00:00', strtotime('-' . ($days - 1) . ' days'));

        $summary = $this->db->fetchOne(
            'SELECT COUNT(*) AS total_mensagens,
                    COUNT(DISTINCT visitante_hash) AS conversas_unicas,
                    SUM(CASE WHEN respondida = 1 THEN 1 ELSE 0 END) AS respondidas,
                    AVG(confianca) AS confianca_media
             FROM bot_logs
             WHERE created_at >= :since',
            [':since' => $since]
        ) ?: [];

        $total       = (int)($summary['total_mensagens'] ?? 0);
        $respondidas = (int)($summary['respondidas'] ?? 0);
        $taxa        = $total > 0 ? round(($respondidas / $total) * 100, 1) : 0.0;

        $intents = $this->db->fetchAll(
            'SELECT intencao, COUNT(*) AS total
             FROM bot_logs
             WHERE created_at >= :since
             GROUP BY intencao
             ORDER BY total DESC
             LIMIT 10',
            [':since' => $since]
        );

        $aberturasBot = 0;
        try {
            $row = $this->db->fetchOne(
                "SELECT COUNT(*) AS total
                 FROM analytics_book_events
                 WHERE origem = 'bot' AND created_at >= :since",
                [':since' => $since]
            );
            $aberturasBot = (int)($row['total'] ?? 0);
        } catch (\Throwable) {
            $aberturasBot = 0;
        }

        $cliquesLojaBot = 0;
        try {
            $row = $this->db->fetchOne(
                "SELECT COUNT(*) AS total
                 FROM cliques_compra
                 WHERE (origem = 'bot' OR origem LIKE 'bot%') AND created_at >= :since",
                [':since' => $since]
            );
            $cliquesLojaBot = (int)($row['total'] ?? 0);
        } catch (\Throwable) {
            $cliquesLojaBot = 0;
        }

        return [
            'dias'              => $days,
            'total_mensagens'   => $total,
            'conversas_unicas'  => (int)($summary['conversas_unicas'] ?? 0),
            'respondidas'       => $respondidas,
            'nao_respondidas'   => max(0, $total - $respondidas),
            'taxa_respondidas'  => $taxa,
            'confianca_media'   => round((float)($summary['confianca_media'] ?? 0), 3),
            'aberturas_livros'  => $aberturasBot,
            'cliques_lojas'     => $cliquesLojaBot,
            'intencoes'         => array_map(static fn (array $r): array => [
                'intencao' => (string)$r['intencao'],
                'total'    => (int)$r['total'],
            ], $intents),
        ];
    }

    public function getCatalogCachePath(): string
    {
        return (defined('CACHE_PATH') ? CACHE_PATH : sys_get_temp_dir()) . '/bot_catalog_v1.json';
    }

    public function invalidateCatalogCache(): void
    {
        $path = $this->getCatalogCachePath();
        if (is_file($path)) {
            @unlink($path);
        }
    }

    public static function catalogCacheTtl(): int
    {
        return self::CATALOG_CACHE_TTL;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function formatFaqRow(array $row): array
    {
        return [
            'id'             => (int)$row['id'],
            'pergunta'       => (string)$row['pergunta'],
            'resposta'       => HtmlSanitizer::clean((string)($row['resposta'] ?? '')),
            'palavras_chave' => (string)($row['palavras_chave'] ?? ''),
            'sinonimos'      => (string)($row['sinonimos'] ?? ''),
            'link_label'     => $row['link_label'] !== null ? (string)$row['link_label'] : null,
            'link_url'       => self::sanitizeInternalUrl(isset($row['link_url']) ? (string)$row['link_url'] : null),
            'ativo'          => (bool)(int)($row['ativo'] ?? 1),
            'ordem'          => (int)($row['ordem'] ?? 0),
            'created_at'     => $row['created_at'] ?? null,
            'updated_at'     => $row['updated_at'] ?? null,
        ];
    }
}
