<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class CategoryRepository
{
    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function all(): array
    {
        $rows = $this->db->fetchAll(
            "SELECT c.*,
                    (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS posts_count,
                    (SELECT COUNT(*) FROM attachments a WHERE a.category_id = c.id) AS attachments_count
             FROM categories c
             ORDER BY c.tipo ASC, c.serie ASC, c.ordem ASC, c.id ASC"
        );
        return array_map(static function (array $r): array {
            $r['id']                = (int)$r['id'];
            $r['serie']             = isset($r['serie']) ? (int)$r['serie'] : null;
            $r['ordem']             = (int)($r['ordem'] ?? 0);
            $r['posts_count']       = (int)($r['posts_count'] ?? 0);
            $r['attachments_count'] = (int)($r['attachments_count'] ?? 0);
            return $r;
        }, $rows);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function byTipo(string $tipo): array
    {
        return $this->db->fetchAll(
            "SELECT * FROM categories WHERE tipo = :tipo ORDER BY serie ASC, ordem ASC, id ASC",
            [":tipo" => $tipo]
        );
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findBySlug(string $slug): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT * FROM categories WHERE slug = :slug LIMIT 1",
            [":slug" => $slug]
        );
        return $row ?: null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT * FROM categories WHERE id = :id LIMIT 1",
            [":id" => $id]
        );
        return $row ?: null;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $this->db->query(
            "INSERT INTO categories (nome, slug, tipo, serie, ordem, created_at)
             VALUES (:nome, :slug, :tipo, :serie, :ordem, NOW())",
            [
                ":nome"  => $data["nome"],
                ":slug"  => $data["slug"],
                ":tipo"  => $data["tipo"] ?? "disciplina",
                ":serie" => !empty($data["serie"]) ? (int) $data["serie"] : null,
                ":ordem" => (int) ($data["ordem"] ?? 0),
            ]
        );

        return (int) $this->db->lastInsertId();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(int $id, array $data): bool
    {
        $stmt = $this->db->query(
            "UPDATE categories SET
                nome = :nome,
                slug = :slug,
                tipo = :tipo,
                serie = :serie,
                ordem = :ordem
             WHERE id = :id",
            [
                ":id"    => $id,
                ":nome"  => $data["nome"],
                ":slug"  => $data["slug"],
                ":tipo"  => $data["tipo"] ?? "disciplina",
                ":serie" => !empty($data["serie"]) ? (int) $data["serie"] : null,
                ":ordem" => (int) ($data["ordem"] ?? 0),
            ]
        );
        return $stmt->rowCount() >= 0;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->query(
            "DELETE FROM categories WHERE id = :id",
            [":id" => $id]
        );
        return $stmt->rowCount() > 0;
    }

    public function hasRelations(int $id): bool
    {
        $postCount = (int) ($this->db->fetchOne(
            "SELECT COUNT(*) AS total FROM posts WHERE category_id = :id",
            [":id" => $id]
        )["total"] ?? 0);

        if ($postCount > 0) {
            return true;
        }

        $attachCount = (int) ($this->db->fetchOne(
            "SELECT COUNT(*) AS total FROM attachments WHERE category_id = :id",
            [":id" => $id]
        )["total"] ?? 0);

        return $attachCount > 0;
    }
}
