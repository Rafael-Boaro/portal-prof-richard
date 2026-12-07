<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Repositories\PostRepository;
use App\Repositories\SettingRepository;
use App\Services\AuthService;

class AdminConfiguracoesController
{
    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $settings = (new SettingRepository())->allAssoc();
        $temas    = (new PostRepository())->allBookTagsWithMeta();

        Response::json([
            'ok'       => true,
            'settings' => [
                'site_nome'             => $settings['site_nome'] ?? 'Portal Prof. Richard',
                'site_descricao'        => $settings['site_descricao'] ?? '',
                'contato_email'         => $settings['contato_email'] ?? 'didaticamaxima@gmail.com',
                'seo_gsc_verification'  => $settings['seo_gsc_verification'] ?? '',
                'seo_bing_verification' => $settings['seo_bing_verification'] ?? '',
                'seo_analytics_id'      => $settings['seo_analytics_id'] ?? '',
            ],
            'temas'    => $temas,
        ]);
    }

    public function update(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $siteNome  = trim((string)$request->getBody('site_nome', 'Portal Prof. Richard'));
        $siteDesc  = trim((string)$request->getBody('site_descricao', ''));
        $email     = trim((string)$request->getBody('contato_email', ''));
        $gsc       = trim((string)$request->getBody('seo_gsc_verification', ''));
        $bing      = trim((string)$request->getBody('seo_bing_verification', ''));
        $analytics = strtoupper(trim((string)$request->getBody('seo_analytics_id', '')));

        $errors = [];
        if ($siteNome === '') {
            $errors['site_nome'] = 'Informe o nome do portal.';
        }
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['contato_email'] = 'Informe um e-mail válido.';
        }
        if ($analytics !== '' && !preg_match('/^G-[A-Z0-9]{6,20}$/', $analytics)) {
            $errors['seo_analytics_id'] = 'Formato esperado para GA4: G-XXXXXXXXXX (ou deixe em branco).';
        }
        if (mb_strlen($gsc) > 120) {
            $errors['seo_gsc_verification'] = 'Código do Google Search Console muito longo.';
        }
        if (mb_strlen($bing) > 120) {
            $errors['seo_bing_verification'] = 'Código do Bing Webmaster muito longo.';
        }

        if (!empty($errors)) {
            Response::json(['ok' => false, 'error' => 'Verifique os campos.', 'errors' => $errors], 422);
        }

        (new SettingRepository())->upsertMany([
            'site_nome'             => mb_substr($siteNome, 0, 120),
            'site_descricao'        => mb_substr($siteDesc, 0, 300),
            'contato_email'         => mb_substr($email, 0, 150),
            'seo_gsc_verification'  => preg_replace('/[^\w.-]/', '', $gsc) ?? '',
            'seo_bing_verification' => preg_replace('/[^\w.-]/', '', $bing) ?? '',
            'seo_analytics_id'      => $analytics,
        ]);

        AuthService::audit('update_settings', 'settings', null, ['gsc' => $gsc !== '', 'bing' => $bing !== '']);

        Response::json([
            'ok'      => true,
            'message' => 'Configurações de SEO atualizadas com sucesso!',
        ]);
    }

    public function updateTema(Request $request): void
    {
        AuthMiddleware::requireAuth($request);
        CsrfMiddleware::validate($request);

        $tagId = (int)$request->getRouteParam('id', 0);
        if ($tagId <= 0) {
            Response::json(['ok' => false, 'error' => 'Tema inválido.'], 422);
        }

        $descricao = trim((string)$request->getBody('descricao', ''));
        $seoTitle  = trim((string)$request->getBody('seo_title', ''));
        $seoDesc   = trim((string)$request->getBody('seo_description', ''));

        (new PostRepository())->updateTagMeta($tagId, [
            'descricao'       => $descricao !== '' ? $descricao : null,
            'seo_title'       => $seoTitle !== '' ? $seoTitle : null,
            'seo_description' => $seoDesc !== '' ? $seoDesc : null,
        ]);

        AuthService::audit('update_tag_seo', 'tags', $tagId, ['seo_title' => $seoTitle]);

        Response::json([
            'ok'      => true,
            'message' => 'Tema atualizado com sucesso!',
            'temas'   => (new PostRepository())->allBookTagsWithMeta(),
        ]);
    }
}
