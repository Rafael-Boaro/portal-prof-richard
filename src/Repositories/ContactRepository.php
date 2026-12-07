<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class ContactRepository
{
    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * @param array{nome: string, email: string, tipo: string, assunto: string, mensagem: string, ip: string} $data
     */
    public function create(array $data): int
    {
        $this->db->query(
            "INSERT INTO contact_messages (nome, email, tipo, assunto, mensagem, ip, lida, created_at)
             VALUES (:nome, :email, :tipo, :assunto, :mensagem, :ip, 0, NOW())",
            [
                ':nome'     => $data['nome'],
                ':email'    => $data['email'],
                ':tipo'     => $data['tipo'],
                ':assunto'  => $data['assunto'],
                ':mensagem' => $data['mensagem'],
                ':ip'       => $data['ip'],
            ]
        );

        return (int)$this->db->lastInsertId();
    }

    /**
     * @return array{items: array<int, array<string, mixed>>, total: int, page: int, perPage: int, totalPages: int}
     */
    public function paginate(int $page = 1, int $perPage = 20): array
    {
        $page    = max(1, $page);
        $perPage = max(1, min(100, $perPage));
        $offset  = ($page - 1) * $perPage;

        $total = (int)($this->db->fetchOne("SELECT COUNT(*) AS total FROM contact_messages")["total"] ?? 0);
        $items = $this->db->fetchAll(
            "SELECT * FROM contact_messages ORDER BY lida ASC, id DESC LIMIT {$perPage} OFFSET {$offset}"
        );

        foreach ($items as &$item) {
            $item['id']   = (int)$item['id'];
            $item['lida'] = !empty($item['lida']);
        }
        unset($item);

        return [
            'items'      => $items,
            'total'      => $total,
            'page'       => $page,
            'perPage'    => $perPage,
            'totalPages' => max(1, (int)ceil($total / $perPage)),
        ];
    }

    public function countUnread(): int
    {
        $row = $this->db->fetchOne("SELECT COUNT(*) AS total FROM contact_messages WHERE lida = 0");
        return (int)($row['total'] ?? 0);
    }

    public function setRead(int $id, bool $read): bool
    {
        $stmt = $this->db->query(
            "UPDATE contact_messages SET lida = :lida WHERE id = :id",
            [':id' => $id, ':lida' => $read ? 1 : 0]
        );
        return $stmt->rowCount() > 0;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->query("DELETE FROM contact_messages WHERE id = :id", [':id' => $id]);
        return $stmt->rowCount() > 0;
    }
}
