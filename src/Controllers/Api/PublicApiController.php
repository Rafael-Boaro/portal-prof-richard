<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\CsrfMiddleware;
use App\Repositories\AnalyticsRepository;
use App\Repositories\AttachmentRepository;
use App\Repositories\BotRepository;
use App\Repositories\CategoryRepository;
use App\Repositories\ClickTrackingRepository;
use App\Repositories\ContactRepository;
use App\Repositories\PostRepository;
use App\Repositories\SettingRepository;
use App\Services\AuthService;
use App\Services\Bot\BotEngine;
use App\Services\CsrfService;

class PublicApiController
{
    public function bootstrap(Request $request): void
    {
        $settings = (new SettingRepository())->allAssoc();
        $posts    = new PostRepository();
        $attach   = new AttachmentRepository();
        $botCfg   = BotRepository::isFeatureEnabled() ? (new BotRepository())->getConfig() : null;

        Response::json([
            'ok'        => true,
            'csrfToken' => CsrfService::token(),
            'site'      => [
                'nome'      => $settings['site_nome'] ?? 'Portal Prof. Richard',
                'descricao' => $settings['site_descricao'] ?? 'Material de apoio pedagógico para o Ensino Médio — Matemática e Física',
                'email'     => $settings['contato_email'] ?? 'didaticamaxima@gmail.com',
            ],
            'stats' => [
                'livros'      => $posts->countBooks(),
                'publicacoes' => $posts->countPublished(),
                'pdfs'        => $attach->countTotal(),
                'downloads'   => $attach->totalDownloads(),
            ],
            'assistente' => $botCfg !== null
                ? ['ativo' => (bool)$botCfg['ativo'], 'nome' => (string)$botCfg['nome']]
                : ['ativo' => false, 'nome' => ''],
        ]);
    }

    public function home(Request $request): void
    {
        $posts  = new PostRepository();
        $attach = new AttachmentRepository();

        $livros         = $posts->byCategory('livros', 50);
        $livrosDestaque = $posts->featuredBooks(8);
        $cursos         = $posts->byCategory('cursos-gratuitos', 12);
        $curiosidades   = $posts->byCategory('curiosidades', 6);
        $destaque       = $posts->destaque(6);

        Response::json([
            'ok'              => true,
            'livros'          => $livros,
            'livros_destaque' => $livrosDestaque,
            'cursos'          => $cursos,
            'curiosidades'    => $curiosidades,
            'destaque'        => $destaque,
            'series_summary'  => $attach->summaryBySerie(),
            'stats'           => [
                'livros'      => count($livros),
                'publicacoes' => $posts->countPublished(),
                'pdfs'        => $attach->countTotal(),
                'downloads'   => $attach->totalDownloads(),
            ],
        ]);
    }

    public function ensinoMedio(Request $request): void
    {
        $serie = (int) $request->getQuery('serie', 1);
        if ($serie < 1 || $serie > 3) {
            $serie = 1;
        }

        $repo  = new AttachmentRepository();
        $posts = new PostRepository();

        Response::json([
            'ok'                  => true,
            'serie'               => $serie,
            'disciplinas'         => $repo->bySerieStructured($serie),
            'series_summary'      => $repo->summaryBySerie(),
            'livros_recomendados' => $posts->recommendBooksForSerie($serie, 3),
        ]);
    }

    public function livros(Request $request): void
    {
        $posts  = new PostRepository();
        $livros = $posts->byCategory('livros', 100);

        $tagsMap = [];
        foreach ($livros as $livro) {
            foreach ($livro['tags'] ?? [] as $tag) {
                $tagsMap[(string)$tag['slug']] = $tag;
            }
        }

        Response::json([
            'ok'     => true,
            'livros' => $livros,
            'tags'   => array_values($tagsMap),
        ]);
    }

    public function livroDetalhe(Request $request): void
    {
        $slug  = trim((string)$request->getRouteParam('slug', ''));
        $posts = new PostRepository();
        $found = $slug !== '' ? $posts->findBookWithNeighbors($slug) : null;

        if (!$found) {
            Response::json([
                'ok'    => false,
                'error' => 'Livro não encontrado.',
            ], 404);
        }

        Response::json([
            'ok'           => true,
            'livro'        => $found['livro'],
            'anterior'     => $found['anterior'],
            'proximo'      => $found['proximo'],
            'relacionados' => $found['relacionados'],
        ]);
    }

    public function livroTema(Request $request): void
    {
        $slug  = trim((string)$request->getRouteParam('slug', ''));
        $posts = new PostRepository();
        $found = $slug !== '' ? $posts->findBooksByTagSlug($slug) : null;

        if (!$found || empty($found['livros'])) {
            Response::json([
                'ok'    => false,
                'error' => 'Tema de livros não encontrado.',
            ], 404);
        }

        Response::json([
            'ok'           => true,
            'tag'          => $found['tag'],
            'livros'       => $found['livros'],
            'outros_temas' => $posts->allBookTagsWithMeta(),
        ]);
    }

    public function materialDetalhe(Request $request): void
    {
        $slug = trim((string)$request->getRouteParam('slug', ''));
        $repo = new AttachmentRepository();
        $item = $slug !== '' ? $repo->findBySlug($slug) : null;

        if (!$item) {
            Response::json([
                'ok'    => false,
                'error' => 'Material em PDF não encontrado.',
            ], 404);
        }

        $posts = new PostRepository();
        $serie = (int)($item['categoria_serie'] ?? 0);
        $recommended = $serie >= 1 && $serie <= 3
            ? $posts->recommendBooksForSerie($serie, 2)
            : $posts->recommendBooksForQuery((string)$item['nome'], 2);

        Response::json([
            'ok'                  => true,
            'material'            => $item,
            'relacionados'        => $repo->relatedInCategory((int)$item['category_id'], (int)$item['id'], 6),
            'livros_recomendados' => $recommended,
        ]);
    }

    public function curiosidades(Request $request): void
    {
        $posts = new PostRepository();
        Response::json([
            'ok'           => true,
            'curiosidades' => $posts->byCategory('curiosidades', 100),
        ]);
    }

    public function busca(Request $request): void
    {
        $q = trim((string) $request->getQuery('q', ''));
        if (mb_strlen($q) > 100) {
            $q = mb_substr($q, 0, 100);
        }

        $postsResultados    = [];
        $anexosResultados   = [];
        $livrosRecomendados = [];

        if ($q !== '') {
            $postRepo           = new PostRepository();
            $postsResultados    = $postRepo->search($q);
            $anexosResultados   = (new AttachmentRepository())->search($q);
            $livrosRecomendados = $postRepo->recommendBooksForQuery($q, 2);
        }

        Response::json([
            'ok'                  => true,
            'q'                   => $q,
            'posts'               => $postsResultados,
            'anexos'              => $anexosResultados,
            'livros_recomendados' => $livrosRecomendados,
            'total'               => count($postsResultados) + count($anexosResultados),
        ]);
    }

    public function contato(Request $request): void
    {
        CsrfMiddleware::validate($request);

        $nome     = $this->stripHeaderBreaks(trim((string) $request->getBody('nome', '')));
        $email    = $this->stripHeaderBreaks(trim((string) $request->getBody('email', '')));
        $tipo     = trim((string) $request->getBody('tipo', 'aluno'));
        $assunto  = $this->stripHeaderBreaks(trim((string) $request->getBody('assunto', 'Contato pelo Portal')));
        $mensagem = trim((string) $request->getBody('mensagem', ''));

        $allowedTipos = ['aluno', 'professor', 'responsavel', 'visitante'];
        if (!in_array($tipo, $allowedTipos, true)) {
            $tipo = 'visitante';
        }

        $errors = [];
        if (mb_strlen($nome) < 2 || mb_strlen($nome) > 120) {
            $errors['nome'] = 'Informe seu nome completo (entre 2 e 120 caracteres).';
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150) {
            $errors['email'] = 'Informe um endereço de e-mail válido.';
        }
        if (mb_strlen($mensagem) < 5 || mb_strlen($mensagem) > 3000) {
            $errors['mensagem'] = 'Escreva sua mensagem (mínimo de 5 caracteres).';
        }

        if (!empty($errors)) {
            Response::json([
                'ok'     => false,
                'error'  => 'Verifique os campos obrigatórios.',
                'errors' => $errors,
            ], 422);
        }

        if ($assunto === '') {
            $assunto = 'Contato pelo Portal';
        }

        $savedId = null;
        try {
            $savedId = (new ContactRepository())->create([
                'nome'     => $nome,
                'email'    => $email,
                'tipo'     => $tipo,
                'assunto'  => $assunto,
                'mensagem' => $mensagem,
                'ip'       => AuthService::clientIp(),
            ]);
        } catch (\Throwable $e) {
            error_log('[Contato DB] ' . $e->getMessage());
        }

        $to      = $_ENV['MAIL_TO'] ?? 'didaticamaxima@gmail.com';
        $subject = '[Portal Prof. Richard] ' . $assunto;

        $body  = "Nova mensagem recebida através do Portal do Prof. Richard:\n\n";
        $body .= "Nome: {$nome} ({$tipo})\n";
        $body .= "E-mail: {$email}\n";
        $body .= "Assunto: {$assunto}\n";
        $body .= "Data: " . date('d/m/Y H:i:s') . "\n\n";
        $body .= "Mensagem:\n{$mensagem}\n";

        $mailFrom = $_ENV['MAIL_FROM'] ?? 'noreply@profrichard.com.br';
        $headers  = [
            'From: ' . $mailFrom,
            'Reply-To: ' . $email,
            'X-Mailer: PHP/' . phpversion(),
            'Content-Type: text/plain; charset=UTF-8',
        ];

        $sent = @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers));
        error_log("[Contato] De: {$nome} <{$email}> | DB ID: " . ($savedId ?? 'n/a') . " | Mail: " . ($sent ? 'sim' : 'não'));

        Response::json([
            'ok'      => true,
            'message' => 'Mensagem enviada com sucesso! O Professor Richard responderá em breve.',
        ]);
    }

    /**
     * Endpoint leve para rastreio de cliques de compra (sendBeacon / fetch keepalive).
     * Não bloqueia a navegação, aplica rate limit anti-spam e anonimiza IP (HMAC-SHA256 com APP_SECRET).
     */
    public function registrarCliqueCompra(Request $request): void
    {
        if (!AnalyticsRepository::isValidOrigin()) {
            Response::json(['ok' => false, 'error' => 'Origem não permitida.'], 403);
        }

        // Não conta cliques do próprio administrador autenticado
        if (AuthService::admin() !== null) {
            Response::json(['ok' => true, 'ignored' => 'admin'], 202);
        }

        $userAgent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
        $webdriver = filter_var($request->getBody('webdriver', false), FILTER_VALIDATE_BOOLEAN);
        if (AnalyticsRepository::isBotOrPrefetch($userAgent, $webdriver)) {
            Response::json(['ok' => true, 'ignored' => 'bot'], 202);
        }

        $postId = (int)$request->getBody('post_id', 0);
        $loja   = $this->stripHeaderBreaks(trim((string)$request->getBody('loja', '')));
        $origem = $this->stripHeaderBreaks(trim((string)$request->getBody('origem', 'vitrine')));

        if ($postId <= 0 || $loja === '') {
            Response::json(['ok' => false, 'error' => 'Dados inválidos.'], 422);
        }

        $post = (new PostRepository())->findById($postId);
        if (!$post || ($post['categoria_slug'] ?? '') !== 'livros' || ($post['status'] ?? '') !== 'publicado') {
            Response::json(['ok' => false, 'error' => 'Livro não encontrado.'], 404);
        }

        try {
            $ip     = AuthService::clientIp();
            $ipHash = ClickTrackingRepository::hashIp($ip);
            if ($ipHash === null) {
                Response::json(['ok' => true, 'disabled' => true], 202);
            }

            $tracker = new ClickTrackingRepository();
            if ($tracker->isRateLimited($ipHash, $postId, $loja)) {
                Response::json(['ok' => true, 'throttled' => true], 202);
            }

            $tracker->record($postId, $loja, $origem !== '' ? $origem : null, $ipHash, $userAgent);

            // Sincroniza funil e agregados diários
            $visitorHash = AnalyticsRepository::dailyVisitorHash($ip, $userAgent);
            (new AnalyticsRepository())->syncStoreClick($postId, $visitorHash);
        } catch (\Throwable $e) {
            error_log('[CliqueCompra] ' . $e->getMessage());
        }

        Response::json(['ok' => true], 201);
    }

    /**
     * Coleta anônima de visita de página (sem cookies, sem IP puro, LGPD).
     * POST /api/public/visita
     */
    public function registrarVisita(Request $request): void
    {
        if (!AnalyticsRepository::isValidOrigin()) {
            Response::json(['ok' => false, 'error' => 'Origem não permitida.'], 403);
        }

        if (AuthService::admin() !== null) {
            Response::json(['ok' => true, 'ignored' => 'admin'], 202);
        }

        $userAgent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
        $webdriver = filter_var($request->getBody('webdriver', false), FILTER_VALIDATE_BOOLEAN);
        if (AnalyticsRepository::isBotOrPrefetch($userAgent, $webdriver)) {
            Response::json(['ok' => true, 'ignored' => 'bot'], 202);
        }

        $rawPath = (string)$request->getBody('path', '');
        $path    = AnalyticsRepository::normalizeAllowedPath($rawPath);
        if ($path === null) {
            Response::json(['ok' => true, 'ignored' => 'route'], 202);
        }

        $ip          = AuthService::clientIp();
        $visitorHash = AnalyticsRepository::dailyVisitorHash($ip, $userAgent);
        if ($visitorHash === null) {
            Response::json(['ok' => true, 'disabled' => true], 202);
        }

        $referrer   = $request->getBody('referrer');
        $source     = AnalyticsRepository::classifyReferrer(is_string($referrer) ? $referrer : null);
        $deviceType = AnalyticsRepository::detectDevice($userAgent);

        try {
            $repo   = new AnalyticsRepository();
            $result = $repo->recordVisit($path, $visitorHash, $source, $deviceType);
            Response::json(['ok' => true] + $result, $result['recorded'] ? 201 : 202);
        } catch (\Throwable $e) {
            error_log('[Analytics Visita] ' . $e->getMessage());
            Response::json(['ok' => true, 'recorded' => false], 202);
        }
    }

    /**
     * Coleta anônima de abertura de livro (card/modal ou acesso a /livros/{slug}).
     * POST /api/public/eventos-livro
     */
    public function registrarEventoLivro(Request $request): void
    {
        if (!AnalyticsRepository::isValidOrigin()) {
            Response::json(['ok' => false, 'error' => 'Origem não permitida.'], 403);
        }

        if (AuthService::admin() !== null) {
            Response::json(['ok' => true, 'ignored' => 'admin'], 202);
        }

        $userAgent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
        $webdriver = filter_var($request->getBody('webdriver', false), FILTER_VALIDATE_BOOLEAN);
        if (AnalyticsRepository::isBotOrPrefetch($userAgent, $webdriver)) {
            Response::json(['ok' => true, 'ignored' => 'bot'], 202);
        }

        $postId = (int)$request->getBody('post_id', 0);
        $tipo   = trim((string)$request->getBody('tipo', 'abrir'));
        $origem = $this->stripHeaderBreaks(trim((string)$request->getBody('origem', 'vitrine')));

        if ($postId <= 0 || $tipo !== 'abrir') {
            Response::json(['ok' => false, 'error' => 'Evento inválido.'], 422);
        }

        $post = (new PostRepository())->findById($postId);
        if (!$post || ($post['categoria_slug'] ?? '') !== 'livros' || ($post['status'] ?? '') !== 'publicado') {
            Response::json(['ok' => false, 'error' => 'Livro não encontrado.'], 404);
        }

        $ip          = AuthService::clientIp();
        $visitorHash = AnalyticsRepository::dailyVisitorHash($ip, $userAgent);
        if ($visitorHash === null) {
            Response::json(['ok' => true, 'disabled' => true], 202);
        }

        $referrer   = $request->getBody('referrer');
        $source     = AnalyticsRepository::classifyReferrer(is_string($referrer) ? $referrer : null);
        $deviceType = AnalyticsRepository::detectDevice($userAgent);

        try {
            $repo   = new AnalyticsRepository();
            $result = $repo->recordBookOpen($postId, $origem, $visitorHash, $source, $deviceType);
            Response::json(['ok' => true] + $result, $result['recorded'] ? 201 : 202);
        } catch (\Throwable $e) {
            error_log('[Analytics Livro] ' . $e->getMessage());
            Response::json(['ok' => true, 'recorded' => false], 202);
        }
    }

    /**
     * GET /api/public/assistente/config
     * Retorna configuração pública do Assistente (ou 404 se BOT_ENABLED=false).
     */
    public function assistenteConfig(Request $request): void
    {
        if (!BotRepository::isFeatureEnabled()) {
            Response::json(['ok' => false, 'error' => 'Recurso indisponível.'], 404);
        }

        $cfg = (new BotRepository())->getConfig();
        Response::json([
            'ok'             => true,
            'ativo'          => $cfg['ativo'],
            'nome'           => $cfg['nome'],
            'saudacao'       => $cfg['saudacao'],
            'chips_iniciais' => $cfg['chips_iniciais'],
        ]);
    }

    /**
     * POST /api/public/assistente
     * Processa uma mensagem no motor de regras do Assistente do Prof. Richard.
     */
    public function assistenteMensagem(Request $request): void
    {
        if (!BotRepository::isFeatureEnabled()) {
            Response::json(['ok' => false, 'error' => 'Recurso indisponível.'], 404);
        }

        if (!AnalyticsRepository::isValidOrigin()) {
            Response::json(['ok' => false, 'error' => 'Origem não permitida.'], 403);
        }

        CsrfMiddleware::validate($request);

        $botRepo = new BotRepository();
        $cfg     = $botRepo->getConfig();
        if (!$cfg['ativo']) {
            Response::json(['ok' => false, 'error' => 'Assistente desativado no momento.'], 404);
        }

        $ip          = AuthService::clientIp();
        $userAgent   = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
        $visitorHash = BotRepository::dailyVisitorHash($ip, $userAgent);
        if ($visitorHash === null) {
            Response::json(['ok' => false, 'error' => 'Assistente temporariamente indisponível.'], 503);
        }

        $rate = $botRepo->checkRateLimit($visitorHash);
        if (!$rate['allowed']) {
            if (!empty($rate['retry_after'])) {
                header('Retry-After: ' . (int)$rate['retry_after']);
            }
            Response::json([
                'ok'    => false,
                'code'  => 'RATE_LIMITED',
                'error' => 'Você enviou muitas mensagens em pouco tempo. Aguarde um instante ou use a página de Contato para falar com o Prof. Richard.',
            ], 429);
        }

        $mensagem = trim((string)$request->getBody('mensagem', ''));
        if ($mensagem === '') {
            Response::json([
                'ok'    => false,
                'error' => 'Digite uma pergunta para o assistente.',
            ], 422);
        }

        if (mb_strlen($mensagem) > 300) {
            Response::json([
                'ok'    => false,
                'error' => 'A mensagem deve ter no máximo 300 caracteres.',
            ], 422);
        }

        $estadoRaw = $request->getBody('estado', null);
        $estado    = is_array($estadoRaw) ? $estadoRaw : null;

        $engine   = new BotEngine($botRepo);
        $response = $engine->answer($mensagem, $estado);

        $botRepo->recordLog(
            $visitorHash,
            $mensagem,
            (string)$response['intencao'],
            (float)$response['confianca'],
            (bool)$response['respondida'],
            is_array($response['post_ids'] ?? null) ? $response['post_ids'] : []
        );

        unset($response['post_ids'], $response['respondida']);

        Response::json([
            'ok'       => true,
            'resposta' => $response,
        ]);
    }

    private function stripHeaderBreaks(string $value): string
    {
        return str_replace(["\r", "\n", "\0"], '', $value);
    }
}
