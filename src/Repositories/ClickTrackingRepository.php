<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class ClickTrackingRepository
{
    private const RATE_MAX_PER_MINUTE = 15;
    private const DEDUP_SECONDS       = 15;

    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * Anonimiza o endereço IP com HMAC-SHA256 usando APP_SECRET (LGPD).
     * Retorna null se APP_SECRET estiver vazio (nunca usa chave padrão fixa).
     */
    public static function hashIp(string $ip): ?string
    {
        $secret = defined('APP_SECRET') ? trim((string)APP_SECRET) : '';
        if ($secret === '') {
            error_log('[ClickTracking] APP_SECRET vazio — coleta de cliques desativada por segurança LGPD.');
            return null;
        }

        return hash_hmac('sha256', trim($ip), $secret);
    }

    /**
     * Verifica rate limit anti-spam por ip_hash e deduplicação de clique repetido.
     */
    public function isRateLimited(string $ipHash, int $postId, string $loja): bool
    {
        $oneMinAgo = date('Y-m-d H:i:s', time() - 60);
        $recentRow = $this->db->fetchOne(
            "SELECT COUNT(*) AS total
             FROM cliques_compra
             WHERE ip_hash = :ipHash
               AND created_at >= :since",
            [
                ':ipHash' => $ipHash,
                ':since'  => $oneMinAgo,
            ]
        );

        if ((int)($recentRow['total'] ?? 0) >= self::RATE_MAX_PER_MINUTE) {
            return true;
        }

        $dedupSince = date('Y-m-d H:i:s', time() - self::DEDUP_SECONDS);
        $dupRow     = $this->db->fetchOne(
            "SELECT id
             FROM cliques_compra
             WHERE ip_hash = :ipHash
               AND post_id = :postId
               AND loja = :loja
               AND created_at >= :since
             LIMIT 1",
            [
                ':ipHash' => $ipHash,
                ':postId' => $postId,
                ':loja'   => $loja,
                ':since'  => $dedupSince,
            ]
        );

        return is_array($dupRow);
    }

    public function record(int $postId, string $loja, ?string $origem, string $ipHash, ?string $userAgent): void
    {
        $cleanUa = $userAgent !== null && trim($userAgent) !== ''
            ? mb_substr(trim($userAgent), 0, 255)
            : null;
        $cleanOrigem = $origem !== null && trim($origem) !== ''
            ? mb_substr(trim($origem), 0, 60)
            : null;

        $this->db->query(
            "INSERT INTO cliques_compra (post_id, loja, origem, ip_hash, user_agent, created_at)
             VALUES (:postId, :loja, :origem, :ipHash, :ua, NOW())",
            [
                ':postId' => $postId,
                ':loja'   => mb_substr(trim($loja), 0, 80),
                ':origem' => $cleanOrigem,
                ':ipHash' => $ipHash,
                ':ua'     => $cleanUa,
            ]
        );
    }

    /**
     * Relatório consolidado dos últimos N dias para o painel administrativo.
     *
     * @return array{
     *   dias: int,
     *   total_periodo: int,
     *   total_geral: int,
     *   por_livro: array<int, array{post_id: int, titulo: string, slug: string, imagem_url: string|null, cliques: int}>,
     *   por_loja: array<int, array{loja: string, cliques: int}>
     * }
     */
    public function reportLastDays(int $days = 30): array
    {
        $days  = max(1, min(365, $days));
        $since = $days === 1
            ? date('Y-m-d 00:00:00')
            : date('Y-m-d 00:00:00', strtotime('-' . ($days - 1) . ' days'));

        $totalGeral = (int)($this->db->fetchOne(
            'SELECT COUNT(*) AS total FROM cliques_compra'
        )['total'] ?? 0);

        $totalPeriodo = (int)($this->db->fetchOne(
            'SELECT COUNT(*) AS total FROM cliques_compra WHERE created_at >= :since',
            [':since' => $since]
        )['total'] ?? 0);

        $bookRows = $this->db->fetchAll(
            "SELECT p.id AS post_id,
                    p.titulo,
                    p.slug,
                    p.imagem,
                    COUNT(cc.id) AS cliques
             FROM cliques_compra cc
             JOIN posts p ON p.id = cc.post_id
             WHERE cc.created_at >= :since
             GROUP BY p.id, p.titulo, p.slug, p.imagem
             ORDER BY cliques DESC, p.titulo ASC
             LIMIT 20",
            [':since' => $since]
        );

        $porLivro = [];
        foreach ($bookRows as $r) {
            $porLivro[] = [
                'post_id'    => (int)$r['post_id'],
                'titulo'     => (string)$r['titulo'],
                'slug'       => (string)$r['slug'],
                'imagem_url' => PostRepository::normalizeImageUrl($r['imagem'] ?? null),
                'cliques'    => (int)$r['cliques'],
            ];
        }

        $storeRows = $this->db->fetchAll(
            "SELECT loja, COUNT(id) AS cliques
             FROM cliques_compra
             WHERE created_at >= :since
             GROUP BY loja
             ORDER BY cliques DESC, loja ASC
             LIMIT 15",
            [':since' => $since]
        );

        $porLoja = [];
        foreach ($storeRows as $r) {
            $porLoja[] = [
                'loja'    => (string)$r['loja'],
                'cliques' => (int)$r['cliques'],
            ];
        }

        return [
            'dias'          => $days,
            'total_periodo' => $totalPeriodo,
            'total_geral'   => $totalGeral,
            'por_livro'     => $porLivro,
            'por_loja'      => $porLoja,
        ];
    }
}
