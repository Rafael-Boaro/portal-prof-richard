<?php
declare(strict_types=1);

namespace App\Core;

class Session
{
    private static bool $started = false;

    public static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
            || (int)($_SERVER['SERVER_PORT'] ?? 80) === 443
            || (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https');
    }

    public static function start(): void
    {
        if (self::$started || session_status() === PHP_SESSION_ACTIVE) {
            self::$started = true;
            return;
        }

        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'domain'   => '',
            'secure'   => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);

        session_name('PORTAL_SESS');
        session_start();
        self::$started = true;

        if (!isset($_SESSION['_sess_started'])) {
            $_SESSION['_sess_started'] = time();
        }
    }

    public static function regenerate(bool $deleteOld = true): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id($deleteOld);
        }
    }

    /**
     * Check idle and absolute timeouts. Destroys session if expired.
     * Returns true if session was active and expired.
     */
    public static function checkTimeout(bool $redirectOnExpire = true): bool
    {
        if (!self::$started && session_status() !== PHP_SESSION_ACTIVE) {
            return false;
        }

        if (!isset($_SESSION['admin_id'])) {
            return false;
        }

        $now      = time();
        $idle     = defined('SESSION_LIFETIME')          ? SESSION_LIFETIME          : 7200;
        $absolute = defined('SESSION_ABSOLUTE_LIFETIME') ? SESSION_ABSOLUTE_LIFETIME : 86400;

        $expired = false;
        if (isset($_SESSION['_sess_started']) && ($now - (int)$_SESSION['_sess_started']) > $absolute) {
            $expired = true;
        } elseif (isset($_SESSION['_last_activity']) && ($now - (int)$_SESSION['_last_activity']) > $idle) {
            $expired = true;
        }

        if ($expired) {
            self::destroy();
            if ($redirectOnExpire) {
                $uri = $_SERVER['REQUEST_URI'] ?? '/';
                if (str_starts_with($uri, '/api/')) {
                    Response::json([
                        'ok'    => false,
                        'error' => 'Sessão expirada. Faça login novamente.',
                        'code'  => 'SESSION_EXPIRED',
                    ], 401);
                }
                Response::redirect('/' . (defined('ADMIN_PATH') ? ADMIN_PATH : 'biblioteca'));
            }
            return true;
        }

        $_SESSION['_last_activity'] = $now;
        return false;
    }

    public static function destroy(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            $_SESSION = [];
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                [
                    'expires'  => time() - 42000,
                    'path'     => $params['path'] ?: '/',
                    'domain'   => $params['domain'] ?: '',
                    'secure'   => (bool)$params['secure'],
                    'httponly' => (bool)$params['httponly'],
                    'samesite' => $params['samesite'] ?? 'Strict',
                ]
            );
            session_destroy();
        }
        self::$started = false;
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return $_SESSION[$key] ?? $default;
    }

    public static function set(string $key, mixed $value): void
    {
        $_SESSION[$key] = $value;
    }

    public static function has(string $key): bool
    {
        return isset($_SESSION[$key]);
    }

    public static function remove(string $key): void
    {
        unset($_SESSION[$key]);
    }

    public static function flash(string $key, mixed $value = null): mixed
    {
        if ($value !== null) {
            $_SESSION['_flash'][$key] = $value;
            return null;
        }
        $v = $_SESSION['_flash'][$key] ?? null;
        unset($_SESSION['_flash'][$key]);
        return $v;
    }
}
