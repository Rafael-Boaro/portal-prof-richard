<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\ContactRepository;
use App\Services\AuthService;

class AdminMensagensController
{
    protected ContactRepository $contacts;

    public function __construct()
    {
        $this->contacts = new ContactRepository();
    }

    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $page = (int)$request->getQuery('pagina', 1);

        Response::json([
            'ok'         => true,
            'pagination' => $this->contacts->paginate($page, 20),
            'unread'     => $this->contacts->countUnread(),
        ]);
    }

    public function toggleRead(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id   = (int)$request->getRouteParam('id');
        $read = filter_var($request->getBody('lida', true), FILTER_VALIDATE_BOOLEAN);

        $this->contacts->setRead($id, $read);
        AuthService::audit('toggle_contact_read', 'contact_messages', $id, ['lida' => $read]);

        Response::json([
            'ok'   => true,
            'lida' => $read,
        ]);
    }

    public function destroy(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id = (int)$request->getRouteParam('id');
        if (!$this->contacts->delete($id)) {
            Response::json(['ok' => false, 'error' => 'Mensagem não encontrada.'], 404);
        }

        AuthService::audit('delete_contact_message', 'contact_messages', $id);

        Response::json([
            'ok'      => true,
            'message' => 'Mensagem removida com sucesso.',
        ]);
    }
}
