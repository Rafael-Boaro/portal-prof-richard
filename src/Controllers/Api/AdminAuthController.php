<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\CsrfMiddleware;
use App\Repositories\BotRepository;
use App\Services\AuthService;
use App\Services\CsrfService;

class AdminAuthController
{
    public function session(Request $request): void
    {
        $admin = AuthService::admin();
        Response::json([
            'ok'                  => true,
            'authenticated'       => $admin !== null,
            'admin'               => $admin,
            'csrfToken'           => CsrfService::token(),
            'bot_feature_enabled' => BotRepository::isFeatureEnabled(),
        ]);
    }

    public function login(Request $request): void
    {
        CsrfMiddleware::validate($request);

        $email    = trim((string)$request->getBody('email', ''));
        $password = (string)$request->getBody('password', '');
        $remember = filter_var($request->getBody('remember', false), FILTER_VALIDATE_BOOLEAN);

        $ip = AuthService::clientIp();

        $rateLimit = AuthService::checkRateLimit($ip, $email);
        if ($rateLimit['blocked']) {
            Response::json([
                'ok'           => false,
                'error'        => 'Muitas tentativas sem sucesso. Aguarde alguns minutos antes de tentar novamente.',
                'wait_seconds' => $rateLimit['wait_seconds'],
                'code'         => 'RATE_LIMITED',
            ], 429);
        }

        if ($email === '' || $password === '') {
            Response::json([
                'ok'    => false,
                'error' => 'Credenciais inválidas.',
            ], 401);
        }

        $result = AuthService::attempt($email, $password, $ip);
        if (!$result['success']) {
            Response::json([
                'ok'    => false,
                'error' => 'Credenciais inválidas.',
            ], 401);
        }

        if ($remember && isset($result['admin']['id'])) {
            AuthService::createRememberToken((int)$result['admin']['id']);
        }

        Response::json([
            'ok'        => true,
            'admin'     => $result['admin'],
            'csrfToken' => CsrfService::token(),
        ]);
    }

    public function logout(Request $request): void
    {
        CsrfMiddleware::validate($request);
        AuthService::logout();

        Response::json([
            'ok'        => true,
            'csrfToken' => CsrfService::token(),
        ]);
    }
}
