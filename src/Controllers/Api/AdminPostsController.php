<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\CategoryRepository;
use App\Repositories\PostRepository;
use App\Repositories\SlugRedirectRepository;
use App\Services\AuthService;
use App\Services\HtmlSanitizer;
use App\Services\SlugService;
use App\Services\UploadService;

class AdminPostsController
{
    protected PostRepository $posts;
    protected CategoryRepository $categories;

    public function __construct()
    {
        $this->posts      = new PostRepository();
        $this->categories = new CategoryRepository();
    }

    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $page       = (int)$request->getQuery('pagina', 1);
        $status     = trim((string)$request->getQuery('status', ''));
        $categoryId = (int)$request->getQuery('categoria', 0);
        $search     = trim((string)$request->getQuery('q', ''));

        $filters = [];
        if ($status !== '' && in_array($status, ['publicado', 'rascunho', 'agendado'], true)) {
            $filters['status'] = $status;
        }
        if ($categoryId > 0) {
            $filters['category_id'] = $categoryId;
        }
        if ($search !== '') {
            $filters['q'] = $search;
        }

        Response::json([
            'ok'         => true,
            'pagination' => $this->posts->paginate($page, 15, $filters),
            'categorias' => $this->categories->all(),
        ]);
    }

    public function show(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $id   = (int)$request->getRouteParam('id');
        $post = $this->posts->findById($id);
        if (!$post) {
            Response::json(['ok' => false, 'error' => 'Publicação não encontrada.'], 404);
        }

        Response::json([
            'ok'         => true,
            'post'       => $post,
            'categorias' => $this->categories->all(),
        ]);
    }

    public function store(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $titulo         = trim((string)$request->getBody('titulo', ''));
        $subtitulo      = trim((string)$request->getBody('subtitulo', ''));
        $seoTitle       = trim((string)$request->getBody('seo_title', ''));
        $seoDescription = trim((string)$request->getBody('seo_description', ''));
        $imagemAlt      = trim((string)$request->getBody('imagem_alt', ''));
        $categoryId     = (int)$request->getBody('category_id', 0);
        $descricao      = trim((string)$request->getBody('descricao', ''));
        $conteudo       = (string)$request->getBody('conteudo', '');
        $linkExterno    = trim((string)$request->getBody('link_externo', ''));
        $videoUrl       = trim((string)$request->getBody('video_url', ''));
        $formato        = trim((string)$request->getBody('formato', ''));
        $isbn           = trim((string)$request->getBody('isbn', ''));
        $editora        = trim((string)$request->getBody('editora', ''));
        $dataPub        = trim((string)$request->getBody('data_publicacao', ''));
        $numPaginasRaw  = trim((string)$request->getBody('num_paginas', ''));
        $precoRaw       = str_replace(',', '.', trim((string)$request->getBody('preco', '')));
        $moeda          = strtoupper(trim((string)$request->getBody('moeda', 'BRL'))) ?: 'BRL';
        $destaque       = filter_var($request->getBody('destaque', false), FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $status      = (string)$request->getBody('status', 'publicado');
        $publicarEm  = trim((string)$request->getBody('publicar_em', ''));
        $ordem       = (int)$request->getBody('ordem', 0);
        $tagsInput   = (string)$request->getBody('tags', '');

        $errors   = [];
        $category = $categoryId > 0 ? $this->categories->findById($categoryId) : null;

        if ($titulo === '') {
            $errors['titulo'] = 'O título é obrigatório.';
        }
        if (!$category) {
            $errors['category_id'] = 'Selecione uma categoria válida.';
        }
        if ($linkExterno !== '' && !HtmlSanitizer::isSafeUrl($linkExterno)) {
            $errors['link_externo'] = 'O link externo deve começar com http:// ou https://.';
        }
        if ($videoUrl !== '' && !HtmlSanitizer::isSafeUrl($videoUrl)) {
            $errors['video_url'] = 'O link do vídeo deve começar com https:// (ex.: YouTube).';
        }

        [$linksCompraJson, $primaryStoreUrl] = $this->parsePurchaseLinksInput($request, $errors);
        if (($category['slug'] ?? '') === 'livros' && $linkExterno === '' && $primaryStoreUrl !== null) {
            $linkExterno = $primaryStoreUrl;
        }

        if (!in_array($status, ['publicado', 'rascunho', 'agendado'], true)) {
            $status = 'publicado';
        }
        if ($status === 'agendado' && $publicarEm === '') {
            $errors['publicar_em'] = 'Informe a data e hora para publicação agendada.';
        }

        $imagemCaminho = null;
        $imageFile     = $request->getFile('imagem');
        if ($imageFile && !empty($imageFile['name']) && $imageFile['error'] !== UPLOAD_ERR_NO_FILE) {
            $uploadRes = UploadService::uploadImage($imageFile);
            if ($uploadRes['success']) {
                $imagemCaminho = $uploadRes['path'];
            } else {
                $errors['imagem'] = $uploadRes['error'] ?? 'Erro no upload da imagem.';
            }
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        $baseSlug  = SlugService::generate($titulo);
        $slug      = SlugService::unique($baseSlug, 'posts');
        $adminUser = AuthService::admin();
        $adminId   = $adminUser ? (int)$adminUser['id'] : null;

        $sanitizedContent = $conteudo !== '' ? HtmlSanitizer::sanitize($conteudo) : null;

        $postId = $this->posts->create([
            'category_id'     => $categoryId,
            'admin_id'        => $adminId,
            'titulo'          => $titulo,
            'subtitulo'       => $subtitulo !== '' ? mb_substr($subtitulo, 0, 255) : null,
            'seo_title'       => $seoTitle !== '' ? mb_substr($seoTitle, 0, 120) : null,
            'seo_description' => $seoDescription !== '' ? mb_substr($seoDescription, 0, 200) : null,
            'imagem_alt'      => $imagemAlt !== '' ? mb_substr($imagemAlt, 0, 255) : null,
            'slug'            => $slug,
            'descricao'       => $descricao !== '' ? $descricao : null,
            'conteudo'        => $sanitizedContent,
            'link_externo'    => $linkExterno !== '' ? $linkExterno : null,
            'video_url'       => $videoUrl !== '' ? mb_substr($videoUrl, 0, 600) : null,
            'links_compra'    => $linksCompraJson,
            'formato'         => $formato !== '' ? mb_substr($formato, 0, 120) : null,
            'isbn'            => $isbn !== '' ? mb_substr($isbn, 0, 32) : null,
            'editora'         => $editora !== '' ? mb_substr($editora, 0, 120) : null,
            'data_publicacao' => ($dataPub !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataPub)) ? $dataPub : null,
            'num_paginas'     => ($numPaginasRaw !== '' && (int)$numPaginasRaw > 0) ? (int)$numPaginasRaw : null,
            'preco'           => ($precoRaw !== '' && is_numeric($precoRaw) && (float)$precoRaw > 0) ? round((float)$precoRaw, 2) : null,
            'moeda'           => preg_match('/^[A-Z]{3}$/', $moeda) ? $moeda : 'BRL',
            'imagem'          => $imagemCaminho,
            'destaque'        => $destaque,
            'status'          => $status,
            'publicar_em'     => ($status === 'agendado' && $publicarEm !== '') ? $publicarEm : null,
            'ordem'           => $ordem,
        ]);

        if ($tagsInput !== '') {
            $tagsArray = array_filter(array_map('trim', explode(',', $tagsInput)));
            $this->posts->syncTags($postId, $tagsArray);
        }

        AuthService::audit('create_post', 'posts', $postId, ['titulo' => $titulo]);

        Response::json([
            'ok'      => true,
            'message' => 'Publicação criada com sucesso!',
            'post'    => $this->posts->findById($postId),
        ], 201);
    }

    public function update(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id   = (int)$request->getRouteParam('id');
        $post = $this->posts->findById($id);
        if (!$post) {
            Response::json(['ok' => false, 'error' => 'Publicação não encontrada.'], 404);
        }

        $titulo         = trim((string)$request->getBody('titulo', ''));
        $subtitulo      = trim((string)$request->getBody('subtitulo', ''));
        $seoTitle       = trim((string)$request->getBody('seo_title', ''));
        $seoDescription = trim((string)$request->getBody('seo_description', ''));
        $imagemAlt      = trim((string)$request->getBody('imagem_alt', ''));
        $categoryId     = (int)$request->getBody('category_id', 0);
        $descricao      = trim((string)$request->getBody('descricao', ''));
        $conteudo       = (string)$request->getBody('conteudo', '');
        $linkExterno    = trim((string)$request->getBody('link_externo', ''));
        $videoUrl       = trim((string)$request->getBody('video_url', ''));
        $formato        = trim((string)$request->getBody('formato', ''));
        $isbn           = trim((string)$request->getBody('isbn', ''));
        $editora        = trim((string)$request->getBody('editora', ''));
        $dataPub        = trim((string)$request->getBody('data_publicacao', ''));
        $numPaginasRaw  = trim((string)$request->getBody('num_paginas', ''));
        $precoRaw       = str_replace(',', '.', trim((string)$request->getBody('preco', '')));
        $moeda          = strtoupper(trim((string)$request->getBody('moeda', 'BRL'))) ?: 'BRL';
        $destaque       = filter_var($request->getBody('destaque', false), FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $status      = (string)$request->getBody('status', 'publicado');
        $publicarEm  = trim((string)$request->getBody('publicar_em', ''));
        $ordem       = (int)$request->getBody('ordem', 0);
        $tagsInput   = (string)$request->getBody('tags', '');

        $errors   = [];
        $category = $categoryId > 0 ? $this->categories->findById($categoryId) : null;

        if ($titulo === '') {
            $errors['titulo'] = 'O título é obrigatório.';
        }
        if (!$category) {
            $errors['category_id'] = 'Selecione uma categoria válida.';
        }
        if ($linkExterno !== '' && !HtmlSanitizer::isSafeUrl($linkExterno)) {
            $errors['link_externo'] = 'O link externo deve começar com http:// ou https://.';
        }
        if ($videoUrl !== '' && !HtmlSanitizer::isSafeUrl($videoUrl)) {
            $errors['video_url'] = 'O link do vídeo deve começar com https:// (ex.: YouTube).';
        }

        [$linksCompraJson, $primaryStoreUrl] = $this->parsePurchaseLinksInput($request, $errors);
        if (($category['slug'] ?? '') === 'livros' && $primaryStoreUrl !== null) {
            $linkExterno = $primaryStoreUrl;
        }

        if (!in_array($status, ['publicado', 'rascunho', 'agendado'], true)) {
            $status = 'publicado';
        }
        if ($status === 'agendado' && $publicarEm === '') {
            $errors['publicar_em'] = 'Informe a data e hora para publicação agendada.';
        }

        $sanitizedContent = $conteudo !== '' ? HtmlSanitizer::sanitize($conteudo) : null;

        $dataToUpdate = [
            'category_id'     => $categoryId,
            'titulo'          => $titulo,
            'subtitulo'       => $subtitulo !== '' ? mb_substr($subtitulo, 0, 255) : null,
            'seo_title'       => $seoTitle !== '' ? mb_substr($seoTitle, 0, 120) : null,
            'seo_description' => $seoDescription !== '' ? mb_substr($seoDescription, 0, 200) : null,
            'imagem_alt'      => $imagemAlt !== '' ? mb_substr($imagemAlt, 0, 255) : null,
            'slug'            => $post['slug'],
            'descricao'       => $descricao !== '' ? $descricao : null,
            'conteudo'        => $sanitizedContent,
            'link_externo'    => $linkExterno !== '' ? $linkExterno : null,
            'video_url'       => $videoUrl !== '' ? mb_substr($videoUrl, 0, 600) : null,
            'links_compra'    => $linksCompraJson,
            'formato'         => $formato !== '' ? mb_substr($formato, 0, 120) : null,
            'isbn'            => $isbn !== '' ? mb_substr($isbn, 0, 32) : null,
            'editora'         => $editora !== '' ? mb_substr($editora, 0, 120) : null,
            'data_publicacao' => ($dataPub !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataPub)) ? $dataPub : null,
            'num_paginas'     => ($numPaginasRaw !== '' && (int)$numPaginasRaw > 0) ? (int)$numPaginasRaw : null,
            'preco'           => ($precoRaw !== '' && is_numeric($precoRaw) && (float)$precoRaw > 0) ? round((float)$precoRaw, 2) : null,
            'moeda'           => preg_match('/^[A-Z]{3}$/', $moeda) ? $moeda : 'BRL',
            'destaque'        => $destaque,
            'status'          => $status,
            'publicar_em'     => ($status === 'agendado' && $publicarEm !== '') ? $publicarEm : null,
            'ordem'           => $ordem,
        ];

        $oldSlug    = (string)$post['slug'];
        $customSlug = trim((string)$request->getBody('slug', ''));
        if ($customSlug !== '' && $customSlug !== $oldSlug) {
            $baseSlug             = SlugService::generate($customSlug);
            $dataToUpdate['slug'] = SlugService::unique($baseSlug, 'posts', $id);
        }

        $imageFile = $request->getFile('imagem');
        if ($imageFile && !empty($imageFile['name']) && $imageFile['error'] !== UPLOAD_ERR_NO_FILE) {
            $uploadRes = UploadService::uploadImage($imageFile);
            if ($uploadRes['success']) {
                $dataToUpdate['imagem'] = $uploadRes['path'];
            } else {
                $errors['imagem'] = $uploadRes['error'] ?? 'Erro no upload da imagem.';
            }
        } elseif (filter_var($request->getBody('remover_imagem', false), FILTER_VALIDATE_BOOLEAN)) {
            $dataToUpdate['imagem'] = null;
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        $this->posts->update($id, $dataToUpdate);

        // Registra redirecionamento 301 automático quando o slug de um livro é alterado
        if (($category['slug'] ?? '') === 'livros' && $dataToUpdate['slug'] !== $oldSlug) {
            (new SlugRedirectRepository())->record('/livros/' . $oldSlug, '/livros/' . $dataToUpdate['slug']);
        }

        $tagsArray = array_filter(array_map('trim', explode(',', $tagsInput)));
        $this->posts->syncTags($id, $tagsArray);

        AuthService::audit('update_post', 'posts', $id, ['titulo' => $titulo]);

        Response::json([
            'ok'      => true,
            'message' => 'Publicação atualizada com sucesso!',
            'post'    => $this->posts->findById($id),
        ]);
    }

    public function destroy(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id   = (int)$request->getRouteParam('id');
        $post = $this->posts->findById($id);
        if (!$post) {
            Response::json(['ok' => false, 'error' => 'Publicação não encontrada.'], 404);
        }

        $this->posts->delete($id);
        AuthService::audit('delete_post', 'posts', $id, ['titulo' => $post['titulo']]);

        Response::json([
            'ok'      => true,
            'message' => 'Publicação removida com sucesso!',
        ]);
    }

    /**
     * Valida N links de compra (nome da loja, rótulo e URL HTTPS obrigatória).
     *
     * @param array<string, string> $errors
     * @return array{0: string|null, 1: string|null}
     */
    private function parsePurchaseLinksInput(Request $request, array &$errors): array
    {
        $raw = trim((string)$request->getBody('links_compra', ''));
        if ($raw === '') {
            return [null, null];
        }

        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            $errors['links_compra'] = 'Formato inválido para os links de compra.';
            return [null, null];
        }

        $clean      = [];
        $primaryUrl = null;

        foreach (array_slice($decoded, 0, 25) as $idx => $item) {
            if (!is_array($item)) {
                continue;
            }
            $store = trim((string)($item['store'] ?? ''));
            $label = trim((string)($item['label'] ?? $item['subtitle'] ?? ''));
            $url   = trim((string)($item['url'] ?? ''));

            if ($url === '' && $store === '' && $label === '') {
                continue;
            }
            if ($url === '') {
                continue;
            }
            if (!HtmlSanitizer::isHttpsUrl($url)) {
                $errors['links_compra'] = 'Todos os links de loja devem ser URLs HTTPS válidas (item ' . ($idx + 1) . ').';
                continue;
            }
            if ($store === '') {
                $store = 'Loja ' . ($idx + 1);
            }

            if ($primaryUrl === null) {
                $primaryUrl = $url;
            }

            $clean[] = [
                'store'    => mb_substr($store, 0, 60),
                'label'    => mb_substr($label, 0, 80),
                'subtitle' => mb_substr($label, 0, 80),
                'url'      => mb_substr($url, 0, 600),
            ];
        }

        if (empty($clean)) {
            return [null, null];
        }

        $json = json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: null;
        return [$json, $primaryUrl];
    }
}
