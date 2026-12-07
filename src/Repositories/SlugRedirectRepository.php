<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;

class SlugRedirectRepository
{
    protected Database $db;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    public function findTarget(string $oldPath): ?string
    {
        try {
            $row = $this->db->fetchOne(
                'SELECT new_path FROM slug_redirects WHERE old_path = :old LIMIT 1',
                [':old' => $oldPath]
            );
            return is_array($row) && !empty($row['new_path']) ? (string)$row['new_path'] : null;
        } catch (\Throwable) {
            return null;
        }
    }

    public function record(string $oldPath, string $newPath): void
    {
        if ($oldPath === '' || $newPath === '' || $oldPath === $newPath) {
            return;
        }

        try {
            // Evita loops se alguém voltar para um slug antigo
            $this->db->query(
                'DELETE FROM slug_redirects WHERE old_path = :newPath',
                [':newPath' => $newPath]
            );

            // Atualiza cadeias antigas que apontavam para $oldPath -> $newPath
            $this->db->query(
                'UPDATE slug_redirects SET new_path = :newPath WHERE new_path = :oldPath',
                [':newPath' => $newPath, ':oldPath' => $oldPath]
            );

            $this->db->query(
                'INSERT INTO slug_redirects (old_path, new_path, created_at)
                 VALUES (:oldPath, :newPath, NOW())
                 ON DUPLICATE KEY UPDATE new_path = VALUES(new_path)',
                [':oldPath' => $oldPath, ':newPath' => $newPath]
            );
        } catch (\Throwable $e) {
            error_log('[SlugRedirect] ' . $e->getMessage());
        }
    }
}
