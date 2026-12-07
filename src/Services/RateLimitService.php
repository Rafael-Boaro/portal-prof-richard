<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;

/**
 * Rate limiting para o login admin.
 *
 * Estratégia: lê a tabela `login_attempts` (já criada pela migração 003)
 * e conta tentativas falhas recentes por IP e por e-mail.
 *
 * Limites (mesmos que AuthService usa como constantes):
 *   - Por IP  : 5 falhas em 15 min  → bloqueio de 15 min
 *   - Por email: 10 falhas em 1 h   → bloqueio de 1 h
 */
class RateLimitService
{
    // Limite por IP
    private const IP_MAX_ATTEMPTS = 5;
    private const IP_WINDOW       = 900;   // 15 min em segundos

    // Limite por e-mail
    private const EMAIL_MAX_ATTEMPTS = 10;
    private const EMAIL_WINDOW       = 3600; // 1 h em segundos

    // -------------------------------------------------------------------------
    // Verificação
    // -------------------------------------------------------------------------

    /**
     * Verifica se o IP ou o e-mail estão bloqueados.
     *
     * @return array{blocked: bool, reason: string|null, retry_after: int|null}
     */
    public static function check(string $ip, string $email): array
    {
        try {
            $db = Database::getInstance();

            // Checa IP
            $windowIp  = date('Y-m-d H:i:s', time() - self::IP_WINDOW);
            $stmtIp    = $db->prepare(
                "SELECT COUNT(*) AS total
                 FROM login_attempts
                 WHERE ip = :ip
                   AND success = 0
                   AND created_at >= :window"
            );
            $stmtIp->execute([':ip' => $ip, ':window' => $windowIp]);
            $countIp = (int) ($stmtIp->fetch()['total'] ?? 0);

            if ($countIp >= self::IP_MAX_ATTEMPTS) {
                // Calcula quando o bloqueio expira (primeira tentativa + janela)
                $firstStmt = $db->prepare(
                    "SELECT MIN(created_at) AS first_at
                     FROM login_attempts
                     WHERE ip = :ip AND success = 0 AND created_at >= :window"
                );
                $firstStmt->execute([':ip' => $ip, ':window' => $windowIp]);
                $firstAt      = $firstStmt->fetch()['first_at'] ?? null;
                $retryAfter   = $firstAt
                    ? (int) strtotime($firstAt) + self::IP_WINDOW - time()
                    : self::IP_WINDOW;

                return [
                    'blocked'     => true,
                    'reason'      => 'ip',
                    'retry_after' => max(0, $retryAfter),
                ];
            }

            // Checa e-mail
            if ($email !== '') {
                $windowEmail = date('Y-m-d H:i:s', time() - self::EMAIL_WINDOW);
                $stmtEmail   = $db->prepare(
                    "SELECT COUNT(*) AS total
                     FROM login_attempts
                     WHERE email = :email
                       AND success = 0
                       AND created_at >= :window"
                );
                $stmtEmail->execute([':email' => $email, ':window' => $windowEmail]);
                $countEmail = (int) ($stmtEmail->fetch()['total'] ?? 0);

                if ($countEmail >= self::EMAIL_MAX_ATTEMPTS) {
                    return [
                        'blocked'     => true,
                        'reason'      => 'email',
                        'retry_after' => self::EMAIL_WINDOW,
                    ];
                }
            }

            return ['blocked' => false, 'reason' => null, 'retry_after' => null];

        } catch (\Throwable $e) {
            // Em caso de falha na consulta, não bloqueia (fail-open controlado)
            error_log('[RateLimitService::check] ' . $e->getMessage());
            return ['blocked' => false, 'reason' => null, 'retry_after' => null];
        }
    }

    // -------------------------------------------------------------------------
    // Limpeza
    // -------------------------------------------------------------------------

    /**
     * Remove tentativas antigas (manutenção — pode chamar via cron ou CLI).
     * Mantém apenas os últimos SESSION_ABSOLUTE_LIFETIME segundos de logs.
     */
    public static function purgeOld(int $olderThanSeconds = 86400): void
    {
        try {
            $db      = Database::getInstance();
            $cutoff  = date('Y-m-d H:i:s', time() - $olderThanSeconds);
            $stmt    = $db->prepare(
                "DELETE FROM login_attempts WHERE created_at < :cutoff"
            );
            $stmt->execute([':cutoff' => $cutoff]);
        } catch (\Throwable $e) {
            error_log('[RateLimitService::purgeOld] ' . $e->getMessage());
        }
    }
}
