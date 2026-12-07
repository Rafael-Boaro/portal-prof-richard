<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Session;

class CsrfService
{
    private const TOKEN_KEY = '_csrf_token';

    /**
     * Gera (ou reutiliza) token CSRF da sessão.
     */
    public static function token(): string
    {
        Session::start();
        $token = Session::get(self::TOKEN_KEY);

        if (!is_string($token) || empty($token)) {
            $token = bin2hex(random_bytes(32));
            Session::set(self::TOKEN_KEY, $token);
        }

        return $token;
    }

    /**
     * Renderiza campo hidden com o token.
     */
    public static function field(): string
    {
        $token = htmlspecialchars(self::token(), ENT_QUOTES, 'UTF-8');
        return '<input type="hidden" name="_csrf_token" value="' . $token . '">';
    }

    /**
     * Valida o token enviado — usa hash_equals() para evitar timing attacks.
     */
    public static function validate(?string $submitted): bool
    {
        if ($submitted === null || $submitted === '') {
            return false;
        }

        Session::start();
        $stored = Session::get(self::TOKEN_KEY);

        if (!is_string($stored) || empty($stored)) {
            return false;
        }

        return hash_equals($stored, $submitted);
    }

    /**
     * Lança exceção se inválido (use em middleware).
     *
     * @throws \RuntimeException
     */
    public static function validateOrFail(?string $submitted): void
    {
        if (!self::validate($submitted)) {
            throw new \RuntimeException('Token CSRF inválido ou expirado.');
        }
    }
}
