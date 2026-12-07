<?php
declare(strict_types=1);

date_default_timezone_set('America/Sao_Paulo');

// Parse manual do .env (sem dependência externa no boot)
$envFile = dirname(__DIR__) . '/.env';
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines !== false) {
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                continue;
            }
            if (!str_contains($line, '=')) {
                continue;
            }
            [$key, $value] = explode('=', $line, 2);
            $value = trim($value, " \t\n\r\0\x0B\"'");
            $key   = trim($key);
            $_ENV[$key] = $value;
            putenv("$key=$value");
        }
    }
}

define('APP_ROOT', dirname(__DIR__));
if (!defined('PUBLIC_PATH')) {
    define('PUBLIC_PATH', APP_ROOT . '/public');
}
define('APP_ENV', $_ENV['APP_ENV'] ?? 'production');
define('APP_DEBUG', filter_var($_ENV['APP_DEBUG'] ?? false, FILTER_VALIDATE_BOOLEAN));
define('APP_SECRET', $_ENV['APP_SECRET'] ?? '');
define('APP_URL', rtrim($_ENV['APP_URL'] ?? '', '/'));

$rawAdminPath = trim((string)($_ENV['ADMIN_PATH'] ?? 'biblioteca'), '/');
define('ADMIN_PATH', $rawAdminPath !== '' ? $rawAdminPath : 'biblioteca');

define('STORAGE_PATH', APP_ROOT . '/storage');
define('PDF_PATH', STORAGE_PATH . '/pdfs');
define('UPLOAD_PATH', STORAGE_PATH . '/uploads');
define('LOG_PATH', STORAGE_PATH . '/logs');
define('CACHE_PATH', STORAGE_PATH . '/cache');

foreach ([STORAGE_PATH, PDF_PATH, UPLOAD_PATH, LOG_PATH, CACHE_PATH] as $dir) {
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
}

define('UPLOAD_MAX_SIZE', (int)($_ENV['UPLOAD_MAX_SIZE'] ?? 52428800));
define('SESSION_LIFETIME', (int)($_ENV['SESSION_LIFETIME'] ?? 7200));
define('SESSION_ABSOLUTE_LIFETIME', (int)($_ENV['SESSION_ABSOLUTE_LIFETIME'] ?? 86400));
define('TRUST_PROXY', filter_var($_ENV['TRUST_PROXY'] ?? false, FILTER_VALIDATE_BOOLEAN));
define('BOT_ENABLED', filter_var($_ENV['BOT_ENABLED'] ?? 'true', FILTER_VALIDATE_BOOLEAN));

ini_set('display_errors', APP_DEBUG ? '1' : '0');
ini_set('log_errors', '1');
ini_set('error_log', LOG_PATH . '/php_errors.log');
error_reporting(E_ALL);
