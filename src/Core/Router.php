<?php
declare(strict_types=1);

namespace App\Core;

use App\Repositories\SlugRedirectRepository;
use App\Services\SeoService;

class Router
{
    /** @var array<string, array<string, array{handler: callable|array, params: string[]}>> */
    private array $routes = [];

    /** @var array<string, array{to: string, code: int}> */
    private array $redirects = [];

    public function get(string $path, array|callable $handler): void
    {
        $this->addRoute('GET', $path, $handler);
    }

    public function post(string $path, array|callable $handler): void
    {
        $this->addRoute('POST', $path, $handler);
    }

    public function put(string $path, array|callable $handler): void
    {
        $this->addRoute('PUT', $path, $handler);
    }

    public function patch(string $path, array|callable $handler): void
    {
        $this->addRoute('PATCH', $path, $handler);
    }

    public function delete(string $path, array|callable $handler): void
    {
        $this->addRoute('DELETE', $path, $handler);
    }

    public function redirect(string $from, string $to, int $code = 302): void
    {
        $this->redirects[$from] = ['to' => $to, 'code' => $code];
    }

    private function addRoute(string $method, string $path, array|callable $handler): void
    {
        $paramNames = [];
        $pattern = preg_replace_callback(
            '/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/',
            function (array $m) use (&$paramNames): string {
                $paramNames[] = $m[1];
                return '([^/]+)';
            },
            $path
        );
        $pattern = '#^' . $pattern . '$#';
        $this->routes[$method][$pattern] = [
            'handler' => $handler,
            'params'  => $paramNames,
        ];
    }

    public function dispatch(Request $request): void
    {
        $this->sendSecurityHeaders();

        $method = $request->getMethod();
        $uri    = $request->getUri();

        // Protege rotas administrativas contra indexação e cache
        $adminPath = '/' . (defined('ADMIN_PATH') ? ADMIN_PATH : 'biblioteca');
        if (
            $uri === $adminPath
            || str_starts_with($uri, $adminPath . '/')
            || str_starts_with($uri, '/api' . $adminPath)
        ) {
            header('X-Robots-Tag: noindex, nofollow, noarchive, nosnippet');
            header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
            header('Pragma: no-cache');
        }

        // Redirecionamentos 301 legados
        if (isset($this->redirects[$uri])) {
            $r = $this->redirects[$uri];
            Response::redirect($r['to'], $r['code']);
            return;
        }

        // Redirecionamentos 301 automáticos criados ao alterar slugs de livros ou materiais
        if ($method === 'GET' && !str_starts_with($uri, '/api/')) {
            $slugTarget = (new SlugRedirectRepository())->findTarget($uri);
            if ($slugTarget !== null && $slugTarget !== $uri) {
                Response::redirect($slugTarget, 301);
                return;
            }
        }

        // Rotas explícitas (APIs, downloads, etc.)
        foreach ($this->routes[$method] ?? [] as $pattern => $route) {
            if (preg_match($pattern, $uri, $matches)) {
                array_shift($matches);
                $params = array_combine($route['params'], $matches) ?: [];
                $request->setRouteParams($params);
                $this->call($route['handler'], $request);
                return;
            }
        }

        // Qualquer rota /api/* inexistente retorna JSON 404
        if (str_starts_with($uri, '/api/')) {
            Response::json([
                'ok'    => false,
                'error' => 'Endpoint não encontrado.',
            ], 404);
        }

        // SPA Fallback: serve o build do React (public/index.html) enriquecido com SEO (Open Graph, JSON-LD, status HTTP real)
        if ($method === 'GET') {
            $spaEntry = PUBLIC_PATH . '/index.html';
            if (file_exists($spaEntry)) {
                $rendered = SeoService::renderSpaHtml($spaEntry, $request);
                Response::html($rendered['html'], $rendered['status']);
            }

            http_response_code(503);
            header('Content-Type: text/html; charset=utf-8');
            echo '<!DOCTYPE html><html lang="pt-BR"><body style="font-family:system-ui;padding:2rem;background:#0b192c;color:#f1f5f9;">'
                . '<h1>Frontend React ainda não compilado</h1>'
                . '<p>Execute <code>cd frontend &amp;&amp; npm install &amp;&amp; npm run build</code> para gerar <code>public/index.html</code>, ou rode <code>npm run dev</code> em desenvolvimento.</p>'
                . '</body></html>';
            return;
        }

        Response::json(['ok' => false, 'error' => 'Método não permitido.'], 405);
    }

    private function sendSecurityHeaders(): void
    {
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
        header('Referrer-Policy: strict-origin-when-cross-origin');
        header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    }

    private function call(array|callable $handler, Request $request): void
    {
        if (is_callable($handler)) {
            $handler($request);
            return;
        }

        [$class, $method] = $handler;

        if (!class_exists($class)) {
            throw new \RuntimeException("Controller class not found: $class");
        }

        $controller = new $class();

        if (!method_exists($controller, $method)) {
            throw new \RuntimeException("Method $method not found in $class");
        }

        $controller->$method($request);
    }
}
