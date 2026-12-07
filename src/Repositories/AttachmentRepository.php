<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class AttachmentRepository
{
    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function bySerieStructured(int $serie): array
    {
        $categories = $this->db->fetchAll(
            "SELECT id, nome, slug, ordem
             FROM categories
             WHERE serie = :serie AND tipo = 'disciplina'
             ORDER BY ordem ASC, id ASC",
            [":serie" => $serie]
        );

        $grouped = [];
        foreach ($categories as $cat) {
            $grouped[(int)$cat['id']] = [
                'category_id'   => (int)$cat['id'],
                'category_name' => (string)$cat['nome'],
                'category_slug' => (string)$cat['slug'],
                'lista'         => [],
                'teorico'       => [],
                'outro'         => [],
            ];
        }

        $sql = "SELECT a.*, c.nome AS categoria_nome, c.slug AS categoria_slug, c.ordem AS categoria_ordem
                FROM attachments a
                JOIN categories c ON c.id = a.category_id
                WHERE c.serie = :serie AND c.tipo = 'disciplina'
                ORDER BY c.ordem ASC, a.tipo ASC, a.ordem ASC, a.id DESC";

        $rows = $this->db->fetchAll($sql, [":serie" => $serie]);

        foreach ($rows as $row) {
            $catId = (int)$row['category_id'];
            $tipo  = in_array($row['tipo'] ?? 'lista', ['lista', 'teorico', 'outro'], true)
                ? $row['tipo']
                : 'outro';

            if (!isset($grouped[$catId])) {
                $grouped[$catId] = [
                    'category_id'   => $catId,
                    'category_name' => (string)$row['categoria_nome'],
                    'category_slug' => (string)$row['categoria_slug'],
                    'lista'         => [],
                    'teorico'       => [],
                    'outro'         => [],
                ];
            }

            $grouped[$catId][$tipo][] = $this->formatRow($row);
        }

        return array_values($grouped);
    }

    /**
     * Resumo por série (1º, 2º e 3º ano) para dashboard pública e badges.
     *
     * @return array<int, array{serie: int, total: int, listas: int, teoricos: int, downloads: int}>
     */
    public function summaryBySerie(): array
    {
        $rows = $this->db->fetchAll(
            "SELECT c.serie,
                    COUNT(a.id) AS total,
                    SUM(CASE WHEN a.tipo = 'lista' THEN 1 ELSE 0 END) AS listas,
                    SUM(CASE WHEN a.tipo = 'teorico' THEN 1 ELSE 0 END) AS teoricos,
                    COALESCE(SUM(a.downloads), 0) AS downloads
             FROM categories c
             LEFT JOIN attachments a ON a.category_id = c.id
             WHERE c.tipo = 'disciplina' AND c.serie IN (1, 2, 3)
             GROUP BY c.serie
             ORDER BY c.serie ASC"
        );

        $out = [];
        foreach ($rows as $r) {
            $out[] = [
                'serie'     => (int)$r['serie'],
                'total'     => (int)$r['total'],
                'listas'    => (int)$r['listas'],
                'teoricos'  => (int)$r['teoricos'],
                'downloads' => (int)$r['downloads'],
            ];
        }
        return $out;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findBySlug(string $slug): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT a.*, c.nome AS categoria_nome, c.slug AS categoria_slug, c.serie AS categoria_serie
             FROM attachments a
             LEFT JOIN categories c ON c.id = a.category_id
             WHERE a.slug = :slug
             LIMIT 1",
            [':slug' => $slug]
        );

        return $row ? $this->formatRow($row) : null;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function relatedInCategory(int $categoryId, int $excludeId, int $limit = 6): array
    {
        $limit = max(1, min(20, $limit));
        $rows  = $this->db->fetchAll(
            "SELECT a.*, c.nome AS categoria_nome, c.slug AS categoria_slug, c.serie AS categoria_serie
             FROM attachments a
             LEFT JOIN categories c ON c.id = a.category_id
             WHERE a.category_id = :catId AND a.id != :excludeId
             ORDER BY a.tipo ASC, a.ordem ASC, a.id DESC
             LIMIT {$limit}",
            [':catId' => $categoryId, ':excludeId' => $excludeId]
        );
        return array_map([$this, 'formatRow'], $rows);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function allForSitemap(): array
    {
        $rows = $this->db->fetchAll(
            "SELECT a.id, a.slug, a.nome, a.tipo, a.updated_at, c.nome AS categoria_nome, c.serie AS categoria_serie
             FROM attachments a
             LEFT JOIN categories c ON c.id = a.category_id
             ORDER BY c.serie ASC, a.ordem ASC, a.id DESC"
        );
        return $rows;
    }

    public function latestUpdatedAt(): ?string
    {
        $row = $this->db->fetchOne('SELECT MAX(updated_at) AS latest FROM attachments');
        return !empty($row['latest']) ? (string)$row['latest'] : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT a.*, c.nome AS categoria_nome, c.slug AS categoria_slug, c.serie AS categoria_serie
             FROM attachments a
             LEFT JOIN categories c ON c.id = a.category_id
             WHERE a.id = :id
             LIMIT 1",
            [":id" => $id]
        );

        return $row ? $this->formatRow($row) : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findByIdAndTipo(int $id, string $tipo): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT a.*, c.nome AS categoria_nome, c.slug AS categoria_slug, c.serie AS categoria_serie
             FROM attachments a
             LEFT JOIN categories c ON c.id = a.category_id
             WHERE a.id = :id AND a.tipo = :tipo
             LIMIT 1",
            [":id" => $id, ":tipo" => $tipo]
        );

        return $row ?: null;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function search(string $q): array
    {
        $cleanQ = trim($q);
        if ($cleanQ === "") {
            return [];
        }

        $booleanTerms = $this->buildBooleanQuery($cleanQ);
        $like         = "%" . $cleanQ . "%";

        if ($booleanTerms !== "") {
            $sql = "SELECT a.*, c.nome AS categoria_nome, c.serie AS categoria_serie
                    FROM attachments a
                    LEFT JOIN categories c ON c.id = a.category_id
                    WHERE (MATCH(a.nome, a.descricao) AGAINST(:q IN BOOLEAN MODE)
                       OR a.nome LIKE :like1 OR a.descricao LIKE :like2)
                    ORDER BY a.downloads DESC, a.id DESC
                    LIMIT 50";

            $rows = $this->db->fetchAll($sql, [
                ":q"     => $booleanTerms,
                ":like1" => $like,
                ":like2" => $like,
            ]);
        } else {
            $sql = "SELECT a.*, c.nome AS categoria_nome, c.serie AS categoria_serie
                    FROM attachments a
                    LEFT JOIN categories c ON c.id = a.category_id
                    WHERE (a.nome LIKE :like1 OR a.descricao LIKE :like2)
                    ORDER BY a.downloads DESC, a.id DESC
                    LIMIT 50";

            $rows = $this->db->fetchAll($sql, [":like1" => $like, ":like2" => $like]);
        }

        return array_map([$this, 'formatRow'], $rows);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $this->db->query(
            "INSERT INTO attachments (
                category_id, admin_id, nome, slug, descricao, seo_title, seo_description, tipo,
                filename, mime_type, tamanho, downloads, ordem, created_at
             ) VALUES (
                :category_id, :admin_id, :nome, :slug, :descricao, :seo_title, :seo_description, :tipo,
                :filename, :mime_type, :tamanho, :downloads, :ordem, NOW()
             )",
            [
                ":category_id"     => (int) $data["category_id"],
                ":admin_id"        => !empty($data["admin_id"]) ? (int) $data["admin_id"] : null,
                ":nome"            => $data["nome"],
                ":slug"            => $data["slug"],
                ":descricao"       => $data["descricao"] ?? null,
                ":seo_title"       => !empty($data["seo_title"]) ? $data["seo_title"] : null,
                ":seo_description" => !empty($data["seo_description"]) ? $data["seo_description"] : null,
                ":tipo"            => $data["tipo"] ?? "lista",
                ":filename"        => $data["filename"],
                ":mime_type"       => $data["mime_type"] ?? "application/pdf",
                ":tamanho"         => !empty($data["tamanho"]) ? (int) $data["tamanho"] : null,
                ":downloads"       => (int) ($data["downloads"] ?? 0),
                ":ordem"           => (int) ($data["ordem"] ?? 0),
            ]
        );

        return (int) $this->db->lastInsertId();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(int $id, array $data): bool
    {
        $fields = [
            "category_id     = :category_id",
            "nome            = :nome",
            "slug            = :slug",
            "descricao       = :descricao",
            "seo_title       = :seo_title",
            "seo_description = :seo_description",
            "tipo            = :tipo",
            "ordem           = :ordem",
            "updated_at      = NOW()",
        ];

        $params = [
            ":id"              => $id,
            ":category_id"     => (int)$data["category_id"],
            ":nome"            => $data["nome"],
            ":slug"            => $data["slug"],
            ":descricao"       => $data["descricao"] ?? null,
            ":seo_title"       => !empty($data["seo_title"]) ? $data["seo_title"] : null,
            ":seo_description" => !empty($data["seo_description"]) ? $data["seo_description"] : null,
            ":tipo"            => $data["tipo"] ?? "lista",
            ":ordem"           => (int)($data["ordem"] ?? 0),
        ];

        if (!empty($data["filename"])) {
            $fields[] = "filename  = :filename";
            $fields[] = "mime_type = :mime_type";
            $fields[] = "tamanho   = :tamanho";
            $params[":filename"]  = $data["filename"];
            $params[":mime_type"] = $data["mime_type"] ?? "application/pdf";
            $params[":tamanho"]   = !empty($data["tamanho"]) ? (int)$data["tamanho"] : null;
        }

        $sql  = "UPDATE attachments SET " . implode(", ", $fields) . " WHERE id = :id";
        $stmt = $this->db->query($sql, $params);
        return $stmt->rowCount() >= 0;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->query(
            "DELETE FROM attachments WHERE id = :id",
            [":id" => $id]
        );
        return $stmt->rowCount() > 0;
    }

    public function incrementDownloads(int $id): void
    {
        $this->db->query(
            "UPDATE attachments SET downloads = downloads + 1 WHERE id = :id",
            [":id" => $id]
        );
    }

    /**
     * @param array{tipo?: string, category_id?: int, serie?: int, q?: string} $filters
     * @return array{items: array<int, array<string, mixed>>, total: int, page: int, perPage: int, totalPages: int}
     */
    public function paginate(int $page = 1, int $perPage = 20, array $filters = []): array
    {
        $page    = max(1, $page);
        $perPage = max(1, min(100, $perPage));
        $offset  = ($page - 1) * $perPage;

        $where  = ["1=1"];
        $params = [];

        if (!empty($filters["tipo"])) {
            $where[] = "a.tipo = :tipo";
            $params[":tipo"] = $filters["tipo"];
        }

        if (!empty($filters["category_id"])) {
            $where[] = "a.category_id = :category_id";
            $params[":category_id"] = (int) $filters["category_id"];
        }

        if (!empty($filters["serie"])) {
            $where[] = "c.serie = :serie";
            $params[":serie"] = (int) $filters["serie"];
        }

        if (!empty($filters["q"])) {
            $likeQ = "%" . trim($filters["q"]) . "%";
            $where[] = "(a.nome LIKE :q1 OR a.descricao LIKE :q2)";
            $params[":q1"] = $likeQ;
            $params[":q2"] = $likeQ;
        }

        $whereClause = implode(" AND ", $where);

        $countSql = "SELECT COUNT(*) AS total
                     FROM attachments a
                     LEFT JOIN categories c ON c.id = a.category_id
                     WHERE {$whereClause}";
        $total = (int) ($this->db->fetchOne($countSql, $params)["total"] ?? 0);

        $itemsSql = "SELECT a.*, c.nome AS categoria_nome, c.serie AS categoria_serie
                     FROM attachments a
                     LEFT JOIN categories c ON c.id = a.category_id
                     WHERE {$whereClause}
                     ORDER BY a.id DESC
                     LIMIT {$perPage} OFFSET {$offset}";
        $items = array_map([$this, 'formatRow'], $this->db->fetchAll($itemsSql, $params));

        return [
            "items"      => $items,
            "total"      => $total,
            "page"       => $page,
            "perPage"    => $perPage,
            "totalPages" => max(1, (int) ceil($total / $perPage)),
        ];
    }

    public function totalDownloads(): int
    {
        $row = $this->db->fetchOne("SELECT COALESCE(SUM(downloads), 0) AS total FROM attachments");
        return (int) ($row["total"] ?? 0);
    }

    public function countTotal(): int
    {
        $row = $this->db->fetchOne("SELECT COUNT(*) AS total FROM attachments");
        return (int) ($row["total"] ?? 0);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function formatRow(array $row): array
    {
        $id   = (int)$row['id'];
        $tipo = (string)($row['tipo'] ?? 'lista');

        $row['id']              = $id;
        $row['category_id']     = (int)$row['category_id'];
        $row['categoria_serie'] = isset($row['categoria_serie']) ? (int)$row['categoria_serie'] : null;
        $row['tamanho']         = isset($row['tamanho']) ? (int)$row['tamanho'] : null;
        $row['downloads']       = (int)($row['downloads'] ?? 0);
        $row['ordem']           = (int)($row['ordem'] ?? 0);
        $row['seo_title']       = isset($row['seo_title']) && trim((string)$row['seo_title']) !== '' ? trim((string)$row['seo_title']) : null;
        $row['seo_description'] = isset($row['seo_description']) && trim((string)$row['seo_description']) !== '' ? trim((string)$row['seo_description']) : null;
        $row['download_url']    = "/download/{$tipo}/{$id}";
        $row['preview_url']     = "/download/{$tipo}/{$id}?view=1";
        $row['page_url']        = '/materiais/' . rawurlencode((string)$row['slug']);

        return $row;
    }

    private function buildBooleanQuery(string $raw): string
    {
        $words = preg_split('/[^\p{L}\p{N}]+/u', $raw, -1, PREG_SPLIT_NO_EMPTY);
        if (!$words) {
            return '';
        }
        $tokens = [];
        foreach (array_slice($words, 0, 8) as $w) {
            if (mb_strlen($w) >= 2) {
                $tokens[] = $w . '*';
            }
        }
        return implode(' ', $tokens);
    }
}
