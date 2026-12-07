<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\CategoryRepository;
use App\Services\AuthService;
use App\Services\SlugService;

class AdminCategoriasController
{
    protected CategoryRepository $categories;

    public function __construct()
    {
        $this->categories = new CategoryRepository();
    }

    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        Response::json([
            'ok'         => true,
            'categorias' => $this->categories->all(),
        ]);
    }

    public function store(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $nome  = trim((string)$request->getBody('nome', ''));
        $tipo  = trim((string)$request->getBody('tipo', 'disciplina'));
        $serie = $request->getBody('serie');
        $ordem = (int)$request->getBody('ordem', 0);

        $serieInt = ($serie !== null && $serie !== '' && (int)$serie >= 1 && (int)$serie <= 3)
            ? (int)$serie
            : null;

        if ($nome === '') {
            Response::json([
                'ok'     => false,
                'error'  => 'O nome da categoria é obrigatório.',
                'errors' => ['nome' => 'O nome da categoria é obrigatório.'],
            ], 422);
        }

        if (!in_array($tipo, ['disciplina', 'colecao'], true)) {
            $tipo = 'disciplina';
        }

        $baseSlug = SlugService::generate($nome);
        if ($serieInt !== null) {
            $baseSlug .= "-{$serieInt}ano";
        }
        $slug = SlugService::unique($baseSlug, 'categories');

        $catId = $this->categories->create([
            'nome'  => $nome,
            'slug'  => $slug,
            'tipo'  => $tipo,
            'serie' => $serieInt,
            'ordem' => $ordem,
        ]);

        AuthService::audit('create_category', 'categories', $catId, ['nome' => $nome]);

        Response::json([
            'ok'        => true,
            'message'   => "Categoria '{$nome}' cadastrada com sucesso!",
            'categoria' => $this->categories->findById($catId),
        ], 201);
    }

    public function update(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id  = (int)$request->getRouteParam('id');
        $cat = $this->categories->findById($id);
        if (!$cat) {
            Response::json(['ok' => false, 'error' => 'Categoria não encontrada.'], 404);
        }

        $nome  = trim((string)$request->getBody('nome', ''));
        $tipo  = trim((string)$request->getBody('tipo', 'disciplina'));
        $serie = $request->getBody('serie');
        $ordem = (int)$request->getBody('ordem', 0);

        $serieInt = ($serie !== null && $serie !== '' && (int)$serie >= 1 && (int)$serie <= 3)
            ? (int)$serie
            : null;

        if ($nome === '') {
            Response::json(['ok' => false, 'error' => 'O nome da categoria não pode ser vazio.'], 422);
        }

        if (!in_array($tipo, ['disciplina', 'colecao'], true)) {
            $tipo = 'disciplina';
        }

        $slug = (string)$cat['slug'];
        if ($nome !== $cat['nome'] || $serieInt !== (isset($cat['serie']) ? (int)$cat['serie'] : null)) {
            $baseSlug = SlugService::generate($nome);
            if ($serieInt !== null) {
                $baseSlug .= "-{$serieInt}ano";
            }
            $slug = SlugService::unique($baseSlug, 'categories', $id);
        }

        $this->categories->update($id, [
            'nome'  => $nome,
            'slug'  => $slug,
            'tipo'  => $tipo,
            'serie' => $serieInt,
            'ordem' => $ordem,
        ]);

        AuthService::audit('update_category', 'categories', $id, ['nome' => $nome]);

        Response::json([
            'ok'        => true,
            'message'   => 'Categoria atualizada com sucesso!',
            'categoria' => $this->categories->findById($id),
        ]);
    }

    public function destroy(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id  = (int)$request->getRouteParam('id');
        $cat = $this->categories->findById($id);
        if (!$cat) {
            Response::json(['ok' => false, 'error' => 'Categoria não encontrada.'], 404);
        }

        if ($this->categories->hasRelations($id)) {
            Response::json([
                'ok'    => false,
                'error' => 'Esta categoria não pode ser excluída pois possui publicações ou materiais em PDF vinculados.',
            ], 409);
        }

        $this->categories->delete($id);
        AuthService::audit('delete_category', 'categories', $id, ['nome' => $cat['nome']]);

        Response::json([
            'ok'      => true,
            'message' => 'Categoria removida com sucesso!',
        ]);
    }
}
