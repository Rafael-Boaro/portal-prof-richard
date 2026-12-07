<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\AdminRepository;
use App\Services\AuthService;

class AdminAdminsController
{
    protected AdminRepository $admins;

    public function __construct()
    {
        $this->admins = new AdminRepository();
    }

    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $current = AuthService::admin();

        Response::json([
            'ok'        => true,
            'admins'    => $this->admins->all(),
            'currentId' => $current ? (int)$current['id'] : 0,
        ]);
    }

    public function store(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $nome         = trim((string)$request->getBody('nome', ''));
        $email        = strtolower(trim((string)$request->getBody('email', '')));
        $senha        = (string)$request->getBody('senha', '');
        $senhaConfirm = (string)$request->getBody('senha_confirm', '');

        $errors = [];
        if ($nome === '') {
            $errors['nome'] = 'O nome é obrigatório.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Informe um endereço de e-mail válido.';
        } elseif ($this->admins->findByEmail($email)) {
            $errors['email'] = 'Este e-mail já está em uso por outro administrador.';
        }

        $passErr = $this->validatePasswordStrength($senha);
        if ($passErr !== null) {
            $errors['senha'] = $passErr;
        } elseif ($senha !== $senhaConfirm) {
            $errors['senha_confirm'] = 'A confirmação de senha não confere.';
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        $adminId = $this->admins->create([
            'nome'  => $nome,
            'email' => $email,
            'senha' => $senha,
            'ativo' => 1,
        ]);

        AuthService::audit('create_admin_account', 'admins', $adminId, ['email' => $email]);

        Response::json([
            'ok'      => true,
            'message' => "Administrador '{$nome}' cadastrado com sucesso!",
            'admin'   => [
                'id'    => $adminId,
                'nome'  => $nome,
                'email' => $email,
                'ativo' => 1,
            ],
        ], 201);
    }

    public function toggleActive(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id          = (int)$request->getRouteParam('id');
        $targetAdmin = $this->admins->findById($id);
        if (!$targetAdmin) {
            Response::json(['ok' => false, 'error' => 'Administrador não encontrado.'], 404);
        }

        $current   = AuthService::admin();
        $currentId = $current ? (int)$current['id'] : 0;

        if ($id === $currentId) {
            Response::json([
                'ok'    => false,
                'error' => 'Você não pode desativar sua própria conta em uso.',
            ], 403);
        }

        $novoStatus = !(bool)$targetAdmin['ativo'];
        $this->admins->setActive($id, $novoStatus);

        $msg = $novoStatus ? 'reativada' : 'desativada';
        AuthService::audit('toggle_admin_status', 'admins', $id, ['ativo' => $novoStatus]);

        Response::json([
            'ok'      => true,
            'ativo'   => $novoStatus,
            'message' => "Conta de '{$targetAdmin['nome']}' foi {$msg} com sucesso!",
        ]);
    }

    public function changePassword(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id          = (int)$request->getRouteParam('id');
        $targetAdmin = $this->admins->findById($id);
        if (!$targetAdmin) {
            Response::json(['ok' => false, 'error' => 'Administrador não encontrado.'], 404);
        }

        $novaSenha     = (string)$request->getBody('nova_senha', '');
        $confirmaSenha = (string)$request->getBody('confirma_senha', '');

        $passErr = $this->validatePasswordStrength($novaSenha);
        if ($passErr !== null) {
            Response::json(['ok' => false, 'error' => $passErr], 422);
        }
        if ($novaSenha !== $confirmaSenha) {
            Response::json(['ok' => false, 'error' => 'A confirmação de senha não confere.'], 422);
        }

        $this->admins->updatePassword($id, $novaSenha);
        AuthService::audit('change_admin_password', 'admins', $id, ['target_email' => $targetAdmin['email']]);

        Response::json([
            'ok'      => true,
            'message' => "Senha de '{$targetAdmin['nome']}' alterada com sucesso!",
        ]);
    }

    private function validatePasswordStrength(string $senha): ?string
    {
        if (strlen($senha) < 12) {
            return 'A senha deve ter no mínimo 12 caracteres.';
        }
        if (!preg_match('/[A-Z]/', $senha) || !preg_match('/[a-z]/', $senha) || !preg_match('/[0-9]/', $senha)) {
            return 'A senha deve conter letras maiúsculas, minúsculas e números.';
        }
        return null;
    }
}
