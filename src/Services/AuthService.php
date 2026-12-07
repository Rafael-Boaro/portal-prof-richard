<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\Session;

class AuthService
{
    private const COOKIE_REMEMBER    = '__Host-remember';
    private const COOKIE_REMEMBER_FB = 'REMEMBER_RICHARD';
    private const REMEMBER_DAYS      = 30;

    private const IP_MAX_ATTEMPTS    = 5;
    private const IP_WINDOW          = 900;    // 15 min

    private const EMAIL_MAX_ATTEMPTS = 10;
    private const EMAIL_WINDOW       = 3600;   // 1 h

    public static function hashPassword(string $password): string
    {
        return password_hash($password, self::preferredAlgo(), self::hashOptions());
    }

    public static function check(): bool
    {
        Session::start();
        Session::checkTimeout(false);

        if (isset($_SESSION['admin_id']) && is_int($_SESSION['admin_id'])) {
            return true;
        }

        return self::checkRememberToken();
    }

    /**
     * @return array{id: int, nome: string, email: string}|null
     */
    public static function admin(): ?array
    {
        if (!self::check()) {
            return null;
        }

        return [
            'id'    => (int)$_SESSION['admin_id'],
            'nome'  => (string)($_SESSION['admin_nome'] ?? ''),
            'email' => (string)($_SESSION['admin_email'] ?? ''),
        ];
    }

    /**
     * @return array{success: bool, admin?: array{id: int, nome: string, email: string}, error?: string}
     */
    public static function attempt(string $email, string $password, string $ip): array
    {
        $pdo  = Database::getInstance()->getPdo();
        $stmt = $pdo->prepare(
            'SELECT id, nome, email, senha, ativo FROM admins WHERE email = :email LIMIT 1'
        );
        $stmt->execute([':email' => strtolower(trim($email))]);
        $admin = $stmt->fetch();

        // Hash falso para prevenir timing attack e enumeração de usuários
        $fakeHash = '$argon2id$v=19$m=65536,t=4,p=1$c2FsdHNhbHRzYWx0$fakehashedvalueXXXXXXXXXXXXXXXXXXXXXXXX';
        $hash     = $admin ? (string)$admin['senha'] : $fakeHash;
        $valid    = password_verify($password, $hash);

        if (!$admin || !$valid || !(bool)$admin['ativo']) {
            self::logAttempt($ip, $email, false);
            return ['success' => false, 'error' => 'Credenciais inválidas.'];
        }

        $algo    = self::preferredAlgo();
        $options = self::hashOptions();
        if (password_needs_rehash((string)$admin['senha'], $algo, $options)) {
            $newHash = password_hash($password, $algo, $options);
            $upd     = $pdo->prepare('UPDATE admins SET senha = :h WHERE id = :id');
            $upd->execute([':h' => $newHash, ':id' => $admin['id']]);
        }

        Session::start();
        Session::regenerate(true);
        $_SESSION['admin_id']       = (int)$admin['id'];
        $_SESSION['admin_nome']     = (string)$admin['nome'];
        $_SESSION['admin_email']    = (string)$admin['email'];
        $_SESSION['_sess_started']  = time();
        $_SESSION['_last_activity'] = time();

        self::logAttempt($ip, $email, true);
        self::audit('login_success', 'admin', (int)$admin['id'], ['ip' => $ip]);

        return [
            'success' => true,
            'admin'   => [
                'id'    => (int)$admin['id'],
                'nome'  => (string)$admin['nome'],
                'email' => (string)$admin['email'],
            ],
        ];
    }

    public static function createRememberToken(int $adminId): void
    {
        $selector      = bin2hex(random_bytes(16)); // 32 hex chars
        $validator     = bin2hex(random_bytes(32)); // 64 hex chars
        $validatorHash = hash('sha256', $validator);
        $expiresAt     = date('Y-m-d H:i:s', time() + (self::REMEMBER_DAYS * 86400));

        $pdo  = Database::getInstance()->getPdo();
        $stmt = $pdo->prepare(
            'INSERT INTO admin_remember_tokens (admin_id, selector, validator_hash, expires_at)
             VALUES (:aid, :sel, :vh, :exp)'
        );
        $stmt->execute([
            ':aid' => $adminId,
            ':sel' => $selector,
            ':vh'  => $validatorHash,
            ':exp' => $expiresAt,
        ]);

        $cookieValue = $selector . ':' . $validator;
        $expires     = time() + (self::REMEMBER_DAYS * 86400);
        self::setRememberCookie($cookieValue, $expires);
    }

    public static function checkRememberToken(): bool
    {
        $cookieName = self::rememberCookieName();
        if (!isset($_COOKIE[$cookieName])) {
            return false;
        }

        $parts = explode(':', (string)$_COOKIE[$cookieName], 2);
        if (count($parts) !== 2) {
            self::clearRememberCookie();
            return false;
        }

        [$selector, $validator] = $parts;
        if (!preg_match('/^[a-f0-9]{16,32}$/', $selector) || !preg_match('/^[a-f0-9]{64}$/', $validator)) {
            self::clearRememberCookie();
            return false;
        }

        $validatorHash = hash('sha256', $validator);

        $pdo  = Database::getInstance()->getPdo();
        $stmt = $pdo->prepare(
            'SELECT rt.id, rt.admin_id, rt.validator_hash, rt.expires_at,
                    a.nome, a.email, a.ativo
             FROM admin_remember_tokens rt
             JOIN admins a ON a.id = rt.admin_id
             WHERE rt.selector = :sel
             LIMIT 1'
        );
        $stmt->execute([':sel' => $selector]);
        $row = $stmt->fetch();

        if (!$row) {
            self::clearRememberCookie();
            return false;
        }

        if (strtotime((string)$row['expires_at']) < time() || !(bool)$row['ativo']) {
            self::deleteRememberToken((int)$row['id']);
            self::clearRememberCookie();
            return false;
        }

        if (!hash_equals((string)$row['validator_hash'], $validatorHash)) {
            // Possível roubo de token: revoga todos os tokens deste admin
            self::deleteAllAdminTokens((int)$row['admin_id']);
            self::clearRememberCookie();
            return false;
        }

        Session::start();
        Session::regenerate(true);
        $_SESSION['admin_id']       = (int)$row['admin_id'];
        $_SESSION['admin_nome']     = (string)$row['nome'];
        $_SESSION['admin_email']    = (string)$row['email'];
        $_SESSION['_sess_started']  = time();
        $_SESSION['_last_activity'] = time();

        self::rotateRememberToken((int)$row['id'], (int)$row['admin_id']);

        self::audit('auto_login', 'admin', (int)$row['admin_id'], [
            'ip'  => self::clientIp(),
            'via' => 'remember',
        ]);

        return true;
    }

    public static function logout(): void
    {
        $admin = self::admin();

        $cookieName = self::rememberCookieName();
        if (isset($_COOKIE[$cookieName])) {
            $parts = explode(':', (string)$_COOKIE[$cookieName], 2);
            if (count($parts) === 2) {
                try {
                    $pdo  = Database::getInstance()->getPdo();
                    $stmt = $pdo->prepare('DELETE FROM admin_remember_tokens WHERE selector = :sel');
                    $stmt->execute([':sel' => $parts[0]]);
                } catch (\Throwable) {
                    // best-effort
                }
            }
            self::clearRememberCookie();
        }

        if ($admin) {
            self::audit('logout', 'admin', (int)$admin['id'], ['ip' => self::clientIp()]);
        }

        Session::destroy();
    }

    /**
     * @return array{blocked: bool, wait_seconds: int}
     */
    public static function checkRateLimit(string $ip, string $email): array
    {
        $pdo   = Database::getInstance()->getPdo();
        $now   = time();
        $email = strtolower(trim($email));

        $ipSince = date('Y-m-d H:i:s', $now - self::IP_WINDOW);
        $stmt    = $pdo->prepare(
            'SELECT COUNT(*) AS cnt FROM login_attempts
             WHERE ip = :ip AND success = 0 AND created_at >= :since'
        );
        $stmt->execute([':ip' => $ip, ':since' => $ipSince]);
        $ipCount = (int)($stmt->fetch()['cnt'] ?? 0);

        if ($ipCount >= self::IP_MAX_ATTEMPTS) {
            $oldest = $pdo->prepare(
                'SELECT MIN(created_at) AS oldest FROM login_attempts
                 WHERE ip = :ip AND success = 0 AND created_at >= :since'
            );
            $oldest->execute([':ip' => $ip, ':since' => $ipSince]);
            $oldestTs    = (int)strtotime((string)($oldest->fetch()['oldest'] ?? 'now'));
            $waitSeconds = max(1, ($oldestTs + self::IP_WINDOW) - $now);

            return ['blocked' => true, 'wait_seconds' => $waitSeconds];
        }

        $emailCount = 0;
        if ($email !== '') {
            $emailSince = date('Y-m-d H:i:s', $now - self::EMAIL_WINDOW);
            $stmt2      = $pdo->prepare(
                'SELECT COUNT(*) AS cnt FROM login_attempts
                 WHERE email = :email AND success = 0 AND created_at >= :since'
            );
            $stmt2->execute([':email' => $email, ':since' => $emailSince]);
            $emailCount = (int)($stmt2->fetch()['cnt'] ?? 0);

            if ($emailCount >= self::EMAIL_MAX_ATTEMPTS) {
                $oldest2 = $pdo->prepare(
                    'SELECT MIN(created_at) AS oldest FROM login_attempts
                     WHERE email = :email AND success = 0 AND created_at >= :since'
                );
                $oldest2->execute([':email' => $email, ':since' => $emailSince]);
                $oldestTs    = (int)strtotime((string)($oldest2->fetch()['oldest'] ?? 'now'));
                $waitSeconds = max(1, ($oldestTs + self::EMAIL_WINDOW) - $now);

                return ['blocked' => true, 'wait_seconds' => $waitSeconds];
            }
        }

        $attempts = max($ipCount, $emailCount);
        if ($attempts >= 2) {
            $delaySec = min(2 ** ($attempts - 1), 8);
            usleep($delaySec * 1_000_000);
        }

        return ['blocked' => false, 'wait_seconds' => 0];
    }

    public static function logAttempt(string $ip, string $email, bool $success): void
    {
        try {
            $pdo  = Database::getInstance()->getPdo();
            $stmt = $pdo->prepare(
                'INSERT INTO login_attempts (ip, email, success) VALUES (:ip, :email, :success)'
            );
            $stmt->execute([
                ':ip'      => $ip,
                ':email'   => strtolower(trim($email)),
                ':success' => $success ? 1 : 0,
            ]);
        } catch (\Throwable $e) {
            error_log('[AuthService::logAttempt] ' . $e->getMessage());
        }
    }

    /**
     * @param array<string, mixed> $details
     */
    public static function audit(
        string $action,
        ?string $targetType = null,
        ?int $targetId = null,
        array $details = []
    ): void {
        try {
            $adminId = $_SESSION['admin_id'] ?? null;
            $ip      = self::clientIp();

            $pdo  = Database::getInstance()->getPdo();
            $stmt = $pdo->prepare(
                'INSERT INTO audit_log (admin_id, action, target_type, target_id, details, ip)
                 VALUES (:aid, :action, :tt, :tid, :details, :ip)'
            );
            $stmt->execute([
                ':aid'     => $adminId,
                ':action'  => $action,
                ':tt'      => $targetType,
                ':tid'     => $targetId,
                ':details' => empty($details)
                    ? null
                    : json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ':ip'      => $ip,
            ]);
        } catch (\Throwable $e) {
            error_log('[AuthService::audit] ' . $e->getMessage());
        }
    }

    public static function clientIp(): string
    {
        if (defined('TRUST_PROXY') && TRUST_PROXY && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            $ips = array_map('trim', explode(',', (string)$_SERVER['HTTP_X_FORWARDED_FOR']));
            $ip  = filter_var($ips[0], FILTER_VALIDATE_IP);
            if ($ip !== false) {
                return $ip;
            }
        }
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }

    private static function rotateRememberToken(int $tokenId, int $adminId): void
    {
        self::deleteRememberToken($tokenId);
        self::createRememberToken($adminId);
    }

    private static function deleteRememberToken(int $tokenId): void
    {
        $pdo  = Database::getInstance()->getPdo();
        $stmt = $pdo->prepare('DELETE FROM admin_remember_tokens WHERE id = :id');
        $stmt->execute([':id' => $tokenId]);
    }

    private static function deleteAllAdminTokens(int $adminId): void
    {
        $pdo  = Database::getInstance()->getPdo();
        $stmt = $pdo->prepare('DELETE FROM admin_remember_tokens WHERE admin_id = :aid');
        $stmt->execute([':aid' => $adminId]);
    }

    private static function rememberCookieName(): string
    {
        return Session::isHttps() ? self::COOKIE_REMEMBER : self::COOKIE_REMEMBER_FB;
    }

    private static function setRememberCookie(string $value, int $expires): void
    {
        setcookie(self::rememberCookieName(), $value, [
            'expires'  => $expires,
            'path'     => '/',
            'domain'   => '',
            'secure'   => Session::isHttps(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }

    private static function clearRememberCookie(): void
    {
        $name = self::rememberCookieName();
        setcookie($name, '', [
            'expires'  => time() - 86400,
            'path'     => '/',
            'domain'   => '',
            'secure'   => Session::isHttps(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
        unset($_COOKIE[$name]);
    }

    private static function preferredAlgo(): int|string
    {
        return defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    }

    /** @return array<string, int> */
    private static function hashOptions(): array
    {
        return defined('PASSWORD_ARGON2ID')
            ? ['memory_cost' => 65536, 'time_cost' => 4, 'threads' => 1]
            : ['cost' => 12];
    }
}
