<?php
declare(strict_types=1);

namespace App\Core;

class Request
{
    private string $method;
    private string $uri;

    /** @var array<string, mixed> */
    private array $body;

    /** @var array<string, mixed> */
    private array $query;

    /** @var array<string, mixed> */
    private array $routeParams = [];

    /** @var array<string, array{name: string, type: string, tmp_name: string, error: int, size: int}> */
    private array $files;

    private function __construct(
        string $method,
        string $uri,
        array $body,
        array $query,
        array $files = []
    ) {
        $this->method = strtoupper($method);
        $this->uri    = $uri;
        $this->body   = $body;
        $this->query  = $query;
        $this->files  = $files;
    }

    public static function fromGlobals(): self
    {
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

        // Strip query string from URI
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        if (($pos = strpos($uri, '?')) !== false) {
            $uri = substr($uri, 0, $pos);
        }
        $uri = '/' . ltrim(rawurldecode($uri), '/');
        if ($uri !== '/' && str_ends_with($uri, '/')) {
            $uri = rtrim($uri, '/');
        }

        $body = $_POST;
        $contentType = $_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '';
        if (empty($body) && $method !== 'GET') {
            $raw = file_get_contents('php://input');
            if (is_string($raw) && $raw !== '') {
                $trimmedRaw = ltrim($raw);
                if (str_contains(strtolower($contentType), 'application/json') || str_starts_with($trimmedRaw, '{')) {
                    $decoded = json_decode($raw, true);
                    if (is_array($decoded)) {
                        $body = $decoded;
                    }
                }
            }
        }

        return new self(
            $method,
            $uri,
            $body,
            $_GET,
            $_FILES
        );
    }

    public function getMethod(): string
    {
        return $this->method;
    }

    public function getUri(): string
    {
        return $this->uri;
    }

    public function isPost(): bool
    {
        return $this->method === 'POST';
    }

    public function isGet(): bool
    {
        return $this->method === 'GET';
    }

    public function expectsJson(): bool
    {
        if (str_starts_with($this->uri, '/api/')) {
            return true;
        }
        $accept = strtolower($_SERVER['HTTP_ACCEPT'] ?? '');
        $xhr    = strtolower($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '');
        return str_contains($accept, 'application/json') || $xhr === 'xmlhttprequest';
    }

    public function getBody(?string $key = null, mixed $default = null): mixed
    {
        if ($key === null) {
            return $this->body;
        }
        return $this->body[$key] ?? $default;
    }

    public function getQuery(?string $key = null, mixed $default = null): mixed
    {
        if ($key === null) {
            return $this->query;
        }
        return $this->query[$key] ?? $default;
    }

    public function getParam(string $key, mixed $default = null): mixed
    {
        return $this->routeParams[$key] ?? $default;
    }

    public function getRouteParam(string $key, mixed $default = null): mixed
    {
        return $this->routeParams[$key] ?? $default;
    }

    /** @param array<string, mixed> $params */
    public function setRouteParams(array $params): void
    {
        $this->routeParams = $params;
    }

    /** @return array<string, mixed> */
    public function getRouteParams(): array
    {
        return $this->routeParams;
    }

    /**
     * @return array{name: string, type: string, tmp_name: string, error: int, size: int}|null
     */
    public function getFile(string $key): ?array
    {
        return $this->files[$key] ?? null;
    }

    public function input(string $key, string $default = ''): string
    {
        $val = $this->body[$key] ?? $default;
        return is_string($val) ? trim($val) : (is_numeric($val) ? (string)$val : $default);
    }

    public function inputInt(string $key, int $default = 0): int
    {
        return (int)($this->body[$key] ?? $default);
    }
}
