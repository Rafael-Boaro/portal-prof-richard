<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Request;
use App\Core\Response;
use App\Middleware\AuthMiddleware;
use App\Repositories\AdminRepository;
use App\Repositories\AnalyticsRepository;
use App\Repositories\AttachmentRepository;
use App\Repositories\ClickTrackingRepository;
use App\Repositories\ContactRepository;
use App\Repositories\PostRepository;

class AdminDashboardController
{
    public function index(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $days = (int)$request->getQuery('dias', 30);
        if (!in_array($days, [1, 7, 30, 90], true)) {
            $days = 30;
        }
        $bypassCache = $request->getQuery('refresh') === '1';

        $postRepo   = new PostRepository();
        $attachRepo = new AttachmentRepository();
        $adminRepo  = new AdminRepository();

        $unreadMessages = 0;
        try {
            $unreadMessages = (new ContactRepository())->countUnread();
        } catch (\Throwable) {
            $unreadMessages = 0;
        }

        $clickReport = [
            'dias'          => $days,
            'total_periodo' => 0,
            'total_geral'   => 0,
            'por_livro'     => [],
            'por_loja'      => [],
        ];
        try {
            $clickReport = (new ClickTrackingRepository())->reportLastDays($days);
        } catch (\Throwable $e) {
            error_log('[Dashboard Clicks] ' . $e->getMessage());
        }

        $analytics = null;
        try {
            $analytics = (new AnalyticsRepository())->getDashboardReport($days, $bypassCache);
        } catch (\Throwable $e) {
            error_log('[Dashboard Analytics] ' . $e->getMessage());
        }

        Response::json([
            'ok'    => true,
            'stats' => [
                'posts_publicados'    => $postRepo->countPublished(),
                'posts_rascunhos'     => $postRepo->countDrafts(),
                'posts_total'         => $postRepo->countTotal(),
                'anexos_total'        => $attachRepo->countTotal(),
                'downloads_total'     => $attachRepo->totalDownloads(),
                'mensagens_nao_lidas' => $unreadMessages,
                'cliques_compra_30d'  => $clickReport['total_periodo'],
            ],
            'cliquesCompra' => $clickReport,
            'analytics'     => $analytics,
            'recentLogs'    => $adminRepo->getRecentAuditLogs(15),
        ]);
    }

    /**
     * Exporta estatísticas do período selecionado em CSV UTF-8 (com BOM para Excel).
     */
    public function exportCsv(Request $request): void
    {
        AuthMiddleware::requireAuth($request);

        $days = (int)$request->getQuery('dias', 30);
        if (!in_array($days, [1, 7, 30, 90], true)) {
            $days = 30;
        }

        $report   = (new AnalyticsRepository())->getDashboardReport($days, true);
        $filename = sprintf('estatisticas-portal-%dd-%s.csv', $days, date('Y-m-d'));

        http_response_code(200);
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Cache-Control: no-store, no-cache, must-revalidate');

        $out = fopen('php://output', 'w');
        if ($out === false) {
            exit;
        }

        // BOM UTF-8 para abrir corretamente no Excel em português
        fwrite($out, "\xEF\xBB\xBF");

        fputcsv($out, ['SECAO', 'ITEM', 'METRICA_1', 'METRICA_2', 'METRICA_3'], ';');

        // Série diária
        foreach ($report['serie_diaria'] ?? [] as $row) {
            fputcsv($out, [
                'Serie Diaria',
                $row['dia'],
                'Visitantes: ' . $row['visitors'],
                'Visualizacoes: ' . $row['pageviews'],
                'Aberturas: ' . $row['book_opens'] . ' | Cliques: ' . $row['store_clicks'],
            ], ';');
        }

        // Livros
        foreach ($report['livros'] ?? [] as $bk) {
            fputcsv($out, [
                'Livros',
                $bk['titulo'],
                'Aberturas: ' . $bk['aberturas'],
                'Cliques em lojas: ' . $bk['cliques'],
                'Conversao: ' . number_format((float)$bk['taxa_conversao'], 1, ',', '.') . '%',
            ], ';');
        }

        // Páginas mais vistas
        foreach ($report['paginas'] ?? [] as $pg) {
            fputcsv($out, [
                'Paginas',
                $pg['rota'],
                'Visualizacoes: ' . $pg['views'],
                'Visitantes unicos: ' . $pg['unique_visitors'],
                '',
            ], ';');
        }

        // Origens
        foreach ($report['origens'] ?? [] as $or) {
            fputcsv($out, [
                'Origens',
                $or['source'],
                'Visitantes: ' . $or['visitors'],
                '',
                '',
            ], ';');
        }

        // Dispositivos
        foreach ($report['dispositivos'] ?? [] as $dv) {
            fputcsv($out, [
                'Dispositivos',
                $dv['device_type'],
                'Visitantes: ' . $dv['visitors'],
                '',
                '',
            ], ';');
        }

        fclose($out);
        exit;
    }
}
