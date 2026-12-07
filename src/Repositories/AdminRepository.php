<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use App\Services\AuthService;

class AdminRepository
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
        return $this->db->fetchAll(
            "SELECT id, nome, email, ativo, created_at, updated_at
             FROM admins
             ORDER BY id ASC"
        );
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT id, nome, email, senha, ativo, created_at, updated_at
             FROM admins
             WHERE id = :id
             LIMIT 1",
            [":id" => $id]
        );

        return $row ?: null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findByEmail(string $email): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT id, nome, email, senha, ativo, created_at, updated_at
             FROM admins
             WHERE email = :email
             LIMIT 1",
            [":email" => strtolower(trim($email))]
        );

        return $row ?: null;
    }

    /**
     * @param array{nome: string, email: string, senha: string, ativo?: int|bool} $data
     */
    public function create(array $data): int
    {
        $hash = AuthService::hashPassword($data["senha"]);

        $this->db->query(
            "INSERT INTO admins (nome, email, senha, ativo, created_at, updated_at)
             VALUES (:nome, :email, :senha, :ativo, NOW(), NOW())",
            [
                ":nome"  => trim($data["nome"]),
                ":email" => strtolower(trim($data["email"])),
                ":senha" => $hash,
                ":ativo" => !empty($data["ativo"]) ? 1 : 0,
            ]
        );

        return (int) $this->db->lastInsertId();
    }

    /**
     * @param array{nome: string, email: string} $data
     */
    public function update(int $id, array $data): bool
    {
        $stmt = $this->db->query(
            "UPDATE admins
             SET nome = :nome, email = :email, updated_at = NOW()
             WHERE id = :id",
            [
                ":id"    => $id,
                ":nome"  => trim($data["nome"]),
                ":email" => strtolower(trim($data["email"])),
            ]
        );

        return $stmt->rowCount() >= 0;
    }

    public function updatePassword(int $id, string $newPassword): bool
    {
        $hash = AuthService::hashPassword($newPassword);

        $stmt = $this->db->query(
            "UPDATE admins
             SET senha = :senha, updated_at = NOW()
             WHERE id = :id",
            [
                ":id"    => $id,
                ":senha" => $hash,
            ]
        );

        return $stmt->rowCount() > 0;
    }

    public function setActive(int $id, bool $active): bool
    {
        $stmt = $this->db->query(
            "UPDATE admins
             SET ativo = :ativo, updated_at = NOW()
             WHERE id = :id",
            [
                ":id"    => $id,
                ":ativo" => $active ? 1 : 0,
            ]
        );

        return $stmt->rowCount() > 0;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getRecentAuditLogs(int $limit = 15): array
    {
        $limit = max(1, min(100, $limit));

        $sql = "SELECT al.*, a.nome AS admin_nome, a.email AS admin_email
                FROM audit_log al
                LEFT JOIN admins a ON a.id = al.admin_id
                ORDER BY al.id DESC
                LIMIT {$limit}";

        return $this->db->fetchAll($sql);
    }
}
