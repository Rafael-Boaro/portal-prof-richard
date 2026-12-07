<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class SettingRepository
{
    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    /**
     * @return array<string, string>
     */
    public function allAssoc(): array
    {
        try {
            $rows = $this->db->fetchAll('SELECT chave, valor FROM settings');
            $out  = [];
            foreach ($rows as $row) {
                $out[(string)$row['chave']] = (string)($row['valor'] ?? '');
            }
            return $out;
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * @param array<string, string> $pairs
     */
    public function upsertMany(array $pairs): void
    {
        foreach ($pairs as $key => $value) {
            $this->db->query(
                'INSERT INTO settings (chave, valor, updated_at)
                 VALUES (:chave, :valor, NOW())
                 ON DUPLICATE KEY UPDATE valor = VALUES(valor), updated_at = NOW()',
                [
                    ':chave' => mb_substr($key, 0, 100),
                    ':valor' => $value,
                ]
            );
        }
    }
}
