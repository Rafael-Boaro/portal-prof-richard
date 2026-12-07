<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\BotRepository;
use App\Repositories\SettingRepository;
use App\Services\AuthService;
use App\Services\Bot\BotEngine;

class AdminAssistenteController
{
    private function guardFeature(): void
    {
        if (!BotRepository::isFeatureEnabled()) {
            Response::json(['ok' => false, 'error' => 'Recurso indisponível.'], 404);
        }
    }

    public function index(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);

        $dias = (int)$request->getQuery('dias', 30);
        if (!in_array($dias, [7, 30, 90], true)) {
            $dias = 30;
        }

        $repo = new BotRepository();
        Response::json([
            'ok'           => true,
            'config'       => $repo->getConfig(),
            'faqs'         => $repo->listAllFaqs(),
            'sem_resposta' => $repo->unansweredGrouped($dias, 30),
            'metricas'     => $repo->metrics($dias),
        ]);
    }

    public function updateConfig(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $ativo    = filter_var($request->getBody('ativo', true), FILTER_VALIDATE_BOOLEAN);
        $nome     = trim((string)$request->getBody('nome', 'Assistente do Prof. Richard'));
        $saudacao = trim((string)$request->getBody('saudacao', ''));
        $limiar   = (float)$request->getBody('limiar', 0.35);

        if ($nome === '') {
            $nome = 'Assistente do Prof. Richard';
        }
        $nome     = mb_substr($nome, 0, 80);
        $saudacao = mb_substr($saudacao, 0, 400);
        $limiar   = max(0.10, min(0.90, round($limiar, 2)));

        (new SettingRepository())->upsertMany([
            'bot_ativo'    => $ativo ? '1' : '0',
            'bot_nome'     => $nome,
            'bot_saudacao' => $saudacao,
            'bot_limiar'   => number_format($limiar, 2, '.', ''),
        ]);

        $repo = new BotRepository();
        $repo->invalidateCatalogCache();
        AuthService::audit('bot_config_updated', 'settings', null, [
            'ativo'  => $ativo,
            'limiar' => $limiar,
        ]);

        Response::json([
            'ok'      => true,
            'message' => 'Configurações do Assistente salvas com sucesso.',
            'config'  => $repo->getConfig(),
        ]);
    }

    public function storeFaq(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $data   = $this->extractFaqInput($request);
        $errors = $this->validateFaqInput($data);
        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos obrigatórios.', 'errors' => $errors], 422);
        }

        $repo = new BotRepository();
        $id   = $repo->createFaq($data);

        AuthService::audit('bot_faq_created', 'bot_conhecimento', $id, [
            'pergunta' => $data['pergunta'],
        ]);

        Response::json([
            'ok'      => true,
            'message' => 'Pergunta cadastrada na base do Assistente.',
            'faq'     => $repo->findFaqById($id),
        ], 201);
    }

    public function updateFaq(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id   = (int)$request->getRouteParam('id', 0);
        $repo = new BotRepository();
        if ($id <= 0 || !$repo->findFaqById($id)) {
            Response::json(['ok' => false, 'error' => 'Item de FAQ não encontrado.'], 404);
        }

        $data   = $this->extractFaqInput($request);
        $errors = $this->validateFaqInput($data);
        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos obrigatórios.', 'errors' => $errors], 422);
        }

        $repo->updateFaq($id, $data);
        AuthService::audit('bot_faq_updated', 'bot_conhecimento', $id, [
            'pergunta' => $data['pergunta'],
        ]);

        Response::json([
            'ok'      => true,
            'message' => 'FAQ atualizada com sucesso.',
            'faq'     => $repo->findFaqById($id),
        ]);
    }

    public function destroyFaq(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $id   = (int)$request->getRouteParam('id', 0);
        $repo = new BotRepository();
        $faq  = $id > 0 ? $repo->findFaqById($id) : null;
        if (!$faq) {
            Response::json(['ok' => false, 'error' => 'Item de FAQ não encontrado.'], 404);
        }

        $repo->deleteFaq($id);
        AuthService::audit('bot_faq_deleted', 'bot_conhecimento', $id, [
            'pergunta' => $faq['pergunta'],
        ]);

        Response::json(['ok' => true, 'message' => 'FAQ removida.']);
    }

    /**
     * POST /api/{ADMIN_PATH}/assistente/testar
     * Simula uma pergunta no motor sem gravar em bot_logs.
     */
    public function testar(Request $request): void
    {
        $this->guardFeature();
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $mensagem = trim((string)$request->getBody('mensagem', ''));
        if ($mensagem === '') {
            Response::json(['ok' => false, 'error' => 'Digite uma pergunta para testar.'], 422);
        }

        $start  = microtime(true);
        $engine = new BotEngine();
        $res    = $engine->answer(mb_substr($mensagem, 0, 300));
        $ms     = round((microtime(true) - $start) * 1000, 1);

        Response::json([
            'ok'        => true,
            'tempo_ms'  => $ms,
            'resultado' => $res,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function extractFaqInput(Request $request): array
    {
        return [
            'pergunta'       => trim((string)$request->getBody('pergunta', '')),
            'resposta'       => trim((string)$request->getBody('resposta', '')),
            'palavras_chave' => trim((string)$request->getBody('palavras_chave', '')),
            'sinonimos'      => trim((string)$request->getBody('sinonimos', '')),
            'link_label'     => trim((string)$request->getBody('link_label', '')),
            'link_url'       => trim((string)$request->getBody('link_url', '')),
            'ativo'          => filter_var($request->getBody('ativo', true), FILTER_VALIDATE_BOOLEAN),
            'ordem'          => (int)$request->getBody('ordem', 0),
        ];
    }

    /**
     * @param array<string, mixed> $data
     * @return array<string, string>
     */
    private function validateFaqInput(array $data): array
    {
        $errors = [];
        if (mb_strlen((string)$data['pergunta']) < 4) {
            $errors['pergunta'] = 'Informe a pergunta (mínimo 4 caracteres).';
        }
        if (mb_strlen(strip_tags((string)$data['resposta'])) < 6) {
            $errors['resposta'] = 'Informe a resposta (mínimo 6 caracteres).';
        }
        if ((string)$data['link_url'] !== '' && BotRepository::sanitizeInternalUrl((string)$data['link_url']) === null) {
            $errors['link_url'] = 'Use apenas caminhos internos começando com / (ex.: /livros ou /ensino-medio).';
        }
        return $errors;
    }
}
