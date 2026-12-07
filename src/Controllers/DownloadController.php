<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Repositories\AttachmentRepository;
use App\Services\SeoService;

class DownloadController
{
    /**
     * Serve um arquivo PDF com segurança fora do webroot.
     * Rota: GET /download/{tipo}/{id}
     */
    public function serve(Request $request): void
    {
        $id   = (int) $request->getRouteParam("id");
        $tipo = (string) $request->getRouteParam("tipo");

        if ($id <= 0 || !in_array($tipo, ["lista", "teorico", "outro"], true)) {
            $this->notFound($request);
        }

        $repo       = new AttachmentRepository();
        $attachment = $repo->findByIdAndTipo($id, $tipo);

        if (!$attachment || empty($attachment["filename"])) {
            $this->notFound($request);
        }

        $baseDir  = realpath(PDF_PATH);
        $rawRel   = ltrim((string)$attachment["filename"], "/\\");
        $candidate = $baseDir ? realpath($baseDir . DIRECTORY_SEPARATOR . $rawRel) : false;

        // Previne path traversal: garante que o caminho real esteja dentro de storage/pdfs
        if (
            !$baseDir
            || !$candidate
            || !str_starts_with($candidate, $baseDir . DIRECTORY_SEPARATOR)
            || !is_file($candidate)
            || !is_readable($candidate)
        ) {
            $this->notFound($request);
        }

        $viewMode    = $request->getQuery("view");
        $isPreview   = ($viewMode === "1" || $viewMode === "inline");
        $disposition = $isPreview ? "inline" : "attachment";

        // Incrementa downloads apenas em download real (ou visualização se explicitamente desejado; mantemos incremento padrão no serve)
        if ($request->getQuery("no_count") !== "1") {
            $repo->incrementDownloads($id);
        }

        $safeFilename = str_replace(["\"", "\r", "\n", "\\"], "", (string) $attachment["nome"]);
        if (!str_ends_with(strtolower($safeFilename), ".pdf")) {
            $safeFilename .= ".pdf";
        }

        while (ob_get_level() > 0) {
            ob_end_clean();
        }

        $canonicalPageUrl = SeoService::resolveBaseUrl() . '/materiais/' . rawurlencode((string)$attachment['slug']);

        header("Content-Type: application/pdf");
        header("Content-Disposition: " . $disposition . "; filename=\"" . addslashes($safeFilename) . "\"; filename*=UTF-8''" . rawurlencode($safeFilename));
        header("Content-Length: " . (string) filesize($candidate));
        header('Link: <' . $canonicalPageUrl . '>; rel="canonical"');
        header("X-Content-Type-Options: nosniff");
        header("X-Frame-Options: SAMEORIGIN");
        header("Cache-Control: private, max-age=0, must-revalidate");
        header("Pragma: public");

        readfile($candidate);
        exit;
    }

    private function notFound(Request $request): never
    {
        if ($request->expectsJson()) {
            Response::json(["ok" => false, "error" => "Arquivo PDF não encontrado."], 404);
        }
        http_response_code(404);
        header("Content-Type: text/plain; charset=utf-8");
        echo "404 — Material em PDF não encontrado.";
        exit;
    }
}
