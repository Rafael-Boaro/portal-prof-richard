<?php
declare(strict_types=1);

// Suporte completo ao servidor embutido do PHP (php -S 0.0.0.0:8000 -t public/ public/index.php)
if (PHP_SAPI === 'cli-server') {
    $reqPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    if (is_string($reqPath) && $reqPath !== '/') {
        $candidate = __DIR__ . rawurldecode($reqPath);
        $realPublic = realpath(__DIR__);
        $realFile = realpath($candidate);
        if (
            $realPublic !== false
            && $realFile !== false
            && str_starts_with($realFile, $realPublic . DIRECTORY_SEPARATOR)
            && is_file($realFile)
        ) {
            return false;
        }
    }
}

require_once dirname(__DIR__) . '/config/config.php';

$vendorAutoload = dirname(__DIR__) . '/vendor/autoload.php';
if (file_exists($vendorAutoload)) {
    require_once $vendorAutoload;
}

// Garante autoloading PSR-4 para novas classes sob App\ mesmo se o classmap do Composer estiver desatualizado
spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file     = APP_ROOT . '/src/' . str_replace('\\', '/', $relative) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use App\Core\Request;
use App\Core\Response;
use App\Core\Router;
use App\Core\Session;

set_exception_handler(static function (\Throwable $e): void {
    error_log('[Uncaught] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    $uri = $_SERVER['REQUEST_URI'] ?? '/';
    if (str_starts_with($uri, '/api/')) {
        Response::json([
            'ok'    => false,
            'error' => APP_DEBUG ? $e->getMessage() : 'Erro interno do servidor.',
        ], 500);
    }
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo APP_DEBUG ? ('Erro: ' . $e->getMessage()) : 'Erro interno do servidor.';
});

Session::start();
Session::checkTimeout(false);

$router = new Router();
require_once dirname(__DIR__) . '/src/routes.php';
$router->dispatch(Request::fromGlobals());
