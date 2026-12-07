<?php
declare(strict_types=1);

namespace App\Core;

class Response
{
    public static function redirect(string $url, int $code = 302): never
    {
        http_response_code($code);
        header('Location: ' . $url, true, $code);
        exit;
    }

    public static function json(mixed $data, int $code = 200): never
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Robots-Tag: noindex, nofollow');
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function setHeader(string $name, string $value): void
    {
        header("$name: $value");
    }

    public static function text(string $content, int $code = 200): never
    {
        http_response_code($code);
        header('Content-Type: text/plain; charset=utf-8');
        echo $content;
        exit;
    }

    public static function html(string $content, int $code = 200): never
    {
        http_response_code($code);
        header('Content-Type: text/html; charset=utf-8');
        echo $content;
        exit;
    }

    public static function htmlFile(string $filePath, int $code = 200): never
    {
        http_response_code($code);
        header('Content-Type: text/html; charset=utf-8');
        readfile($filePath);
        exit;
    }

    public static function status(int $code): void
    {
        http_response_code($code);
    }

    public static function download(string $filePath, string $fileName = ''): never
    {
        if (!file_exists($filePath)) {
            self::status(404);
            exit;
        }

        $fileName = $fileName ?: basename($filePath);
        $mimeType = mime_content_type($filePath) ?: 'application/octet-stream';

        header('Content-Type: ' . $mimeType);
        header('Content-Disposition: attachment; filename="' . addslashes($fileName) . '"');
        header('Content-Length: ' . filesize($filePath));
        header('Cache-Control: no-cache, must-revalidate');
        readfile($filePath);
        exit;
    }
}
