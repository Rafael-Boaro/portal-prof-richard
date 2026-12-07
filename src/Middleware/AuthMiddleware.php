<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Request;
use App\Core\Response;
use App\Services\AuthService;

class AuthMiddleware
{
    public static function requireAuth(?Request $request = null): void
    {
        if (!AuthService::check()) {
            $isApi = $request?->expectsJson()
                ?? str_starts_with($_SERVER['REQUEST_URI'] ?? '/', '/api/');

            if ($isApi) {
                Response::json([
                    'ok'    => false,
                    'error' => 'Não autenticado.',
                    'code'  => 'UNAUTHORIZED',
                ], 401);
            }

            Response::redirect(self::loginUrl(), 302);
        }
    }

    public function handle(Request $request, callable $next): void
    {
        self::requireAuth($request);
        $next($request);
    }

    private static function loginUrl(): string
    {
        $path = defined('ADMIN_PATH') ? ADMIN_PATH : ($_ENV['ADMIN_PATH'] ?? 'biblioteca');
        return '/' . ltrim($path, '/');
    }
}
