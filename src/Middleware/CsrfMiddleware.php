<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\Request;
use App\Core\Response;
use App\Services\CsrfService;

class CsrfMiddleware
{
    public static function validate(?Request $request = null): void
    {
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }

        $bodyToken = $request?->getBody('_csrf_token');
        $token = (is_string($bodyToken) && $bodyToken !== '')
            ? $bodyToken
            : ($_POST['_csrf_token']
                ?? $_SERVER['HTTP_X_CSRF_TOKEN']
                ?? $_SERVER['HTTP_X_XSRF_TOKEN']
                ?? null);

        if (!is_string($token) || !CsrfService::validate($token)) {
            $isApi = $request?->expectsJson()
                ?? str_starts_with($_SERVER['REQUEST_URI'] ?? '/', '/api/');

            if ($isApi) {
                Response::json([
                    'ok'    => false,
                    'error' => 'Token de segurança inválido ou sessão expirada. Recarregue a página.',
                    'code'  => 'CSRF_INVALID',
                ], 419);
            }

            http_response_code(419);
            header('Content-Type: text/plain; charset=utf-8');
            echo '419 — Sessão expirada ou token CSRF inválido.';
            exit;
        }
    }

    public function handle(Request $request, callable $next): void
    {
        self::validate($request);
        $next($request);
    }
}
