<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\AttachmentRepository;
use App\Repositories\CategoryRepository;
use App\Repositories\SlugRedirectRepository;
use App\Services\AuthService;
use App\Services\SlugService;
use App\Services\UploadService;

class AdminAnexosController
{
    protected AttachmentRepository $attachments;
    protected CategoryRepository $categories;

    public function __construct()
    {
        $this->attachments = new AttachmentRepository();
        $this->categories  = new CategoryRepository();
    }

    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $page   = (int)$request->getQuery('pagina', 1);
        $tipo   = trim((string)$request->getQuery('tipo', ''));
        $serie  = (int)$request->getQuery('serie', 0);
        $search = trim((string)$request->getQuery('q', ''));

        $filters = [];
        if ($tipo !== '' && in_array($tipo, ['lista', 'teorico', 'outro'], true)) {
            $filters['tipo'] = $tipo;
        }
        if ($serie >= 1 && $serie <= 3) {
            $filters['serie'] = $serie;
        }
        if ($search !== '') {
            $filters['q'] = $search;
        }

        Response::json([
            'ok'          => true,
            'pagination'  => $this->attachments->paginate($page, 20, $filters),
            'disciplinas' => $this->categories->byTipo('disciplina'),
        ]);
    }

    public function store(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $nome           = trim((string)$request->getBody('nome', ''));
        $categoryId     = (int)$request->getBody('category_id', 0);
        $tipo           = trim((string)$request->getBody('tipo', 'lista'));
        $descricao      = trim((string)$request->getBody('descricao', ''));
        $seoTitle       = trim((string)$request->getBody('seo_title', ''));
        $seoDescription = trim((string)$request->getBody('seo_description', ''));
        $ordem          = (int)$request->getBody('ordem', 0);

        $errors = [];
        if ($nome === '') {
            $errors['nome'] = 'O nome do material é obrigatório.';
        }
        if ($categoryId <= 0 || !$this->categories->findById($categoryId)) {
            $errors['category_id'] = 'Selecione uma disciplina válida.';
        }
        if (!in_array($tipo, ['lista', 'teorico', 'outro'], true)) {
            $tipo = 'lista';
        }

        $file = $request->getFile('arquivo');
        if (!$file || empty($file['name']) || $file['error'] === UPLOAD_ERR_NO_FILE) {
            $errors['arquivo'] = 'Selecione um arquivo PDF válido para upload.';
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        $uploadResult = UploadService::uploadPdf($file);
        if (!$uploadResult['success']) {
            Response::json([
                'ok'     => false,
                'error'  => $uploadResult['error'] ?? 'Erro ao processar arquivo PDF.',
                'errors' => ['arquivo' => $uploadResult['error'] ?? 'Erro no arquivo PDF.'],
            ], 422);
        }

        $baseSlug  = SlugService::generate($nome);
        $slug      = SlugService::unique($baseSlug, 'attachments');
        $adminUser = AuthService::admin();
        $adminId   = $adminUser ? (int)$adminUser['id'] : null;

        $attachId = $this->attachments->create([
            'category_id'     => $categoryId,
            'admin_id'        => $adminId,
            'nome'            => $nome,
            'slug'            => $slug,
            'descricao'       => $descricao !== '' ? $descricao : null,
            'seo_title'       => $seoTitle !== '' ? mb_substr($seoTitle, 0, 120) : null,
            'seo_description' => $seoDescription !== '' ? mb_substr($seoDescription, 0, 200) : null,
            'tipo'            => $tipo,
            'filename'        => $uploadResult['filename'],
            'mime_type'       => $uploadResult['mime_type'] ?? 'application/pdf',
            'tamanho'         => $uploadResult['size'] ?? null,
            'ordem'           => $ordem,
        ]);

        AuthService::audit('create_attachment', 'attachments', $attachId, ['nome' => $nome]);

        Response::json([
            'ok'      => true,
            'message' => "Arquivo PDF '{$nome}' enviado com sucesso!",
            'anexo'   => $this->attachments->findById($attachId),
        ], 201);
    }

    public function update(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id    = (int)$request->getRouteParam('id');
        $anexo = $this->attachments->findById($id);
        if (!$anexo) {
            Response::json(['ok' => false, 'error' => 'Material não encontrado.'], 404);
        }

        $nome           = trim((string)$request->getBody('nome', ''));
        $categoryId     = (int)$request->getBody('category_id', 0);
        $tipo           = trim((string)$request->getBody('tipo', 'lista'));
        $descricao      = trim((string)$request->getBody('descricao', ''));
        $seoTitle       = trim((string)$request->getBody('seo_title', ''));
        $seoDescription = trim((string)$request->getBody('seo_description', ''));
        $customSlug     = trim((string)$request->getBody('slug', ''));
        $ordem          = (int)$request->getBody('ordem', 0);

        $errors = [];
        if ($nome === '') {
            $errors['nome'] = 'O nome do material é obrigatório.';
        }
        if ($categoryId <= 0 || !$this->categories->findById($categoryId)) {
            $errors['category_id'] = 'Selecione uma disciplina válida.';
        }
        if (!in_array($tipo, ['lista', 'teorico', 'outro'], true)) {
            $tipo = 'lista';
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        $oldSlug = (string)$anexo['slug'];
        $newSlug = $oldSlug;
        if ($customSlug !== '' && $customSlug !== $oldSlug) {
            $newSlug = SlugService::unique(SlugService::generate($customSlug), 'attachments', $id);
        }

        $data = [
            'category_id'     => $categoryId,
            'nome'            => $nome,
            'slug'            => $newSlug,
            'descricao'       => $descricao !== '' ? $descricao : null,
            'seo_title'       => $seoTitle !== '' ? mb_substr($seoTitle, 0, 120) : null,
            'seo_description' => $seoDescription !== '' ? mb_substr($seoDescription, 0, 200) : null,
            'tipo'            => $tipo,
            'ordem'           => $ordem,
        ];

        $file = $request->getFile('arquivo');
        if ($file && !empty($file['name']) && $file['error'] !== UPLOAD_ERR_NO_FILE) {
            $uploadResult = UploadService::uploadPdf($file);
            if (!$uploadResult['success']) {
                Response::json([
                    'ok'     => false,
                    'error'  => $uploadResult['error'] ?? 'Erro no PDF.',
                    'errors' => ['arquivo' => $uploadResult['error'] ?? 'Erro no PDF.'],
                ], 422);
            }
            $this->safeDeletePdf($anexo['filename'] ?? null);
            $data['filename']  = $uploadResult['filename'];
            $data['mime_type'] = $uploadResult['mime_type'] ?? 'application/pdf';
            $data['tamanho']   = $uploadResult['size'] ?? null;
        }

        $this->attachments->update($id, $data);
        if ($newSlug !== $oldSlug) {
            (new SlugRedirectRepository())->record('/materiais/' . $oldSlug, '/materiais/' . $newSlug);
        }
        AuthService::audit('update_attachment', 'attachments', $id, ['nome' => $nome]);

        Response::json([
            'ok'      => true,
            'message' => 'Material atualizado com sucesso!',
            'anexo'   => $this->attachments->findById($id),
        ]);
    }

    public function destroy(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id    = (int)$request->getRouteParam('id');
        $anexo = $this->attachments->findById($id);
        if (!$anexo) {
            Response::json(['ok' => false, 'error' => 'Material não encontrado.'], 404);
        }

        $this->safeDeletePdf($anexo['filename'] ?? null);
        $this->attachments->delete($id);
        AuthService::audit('delete_attachment', 'attachments', $id, ['nome' => $anexo['nome']]);

        Response::json([
            'ok'      => true,
            'message' => "Material '{$anexo['nome']}' removido com sucesso!",
        ]);
    }

    private function safeDeletePdf(?string $filename): void
    {
        if (empty($filename)) {
            return;
        }
        $baseDir   = realpath(PDF_PATH);
        $candidate = $baseDir ? realpath($baseDir . DIRECTORY_SEPARATOR . ltrim($filename, '/\\')) : false;
        if ($baseDir && $candidate && str_starts_with($candidate, $baseDir . DIRECTORY_SEPARATOR) && is_file($candidate)) {
            @unlink($candidate);
        }
    }
}
