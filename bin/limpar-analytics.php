#!/usr/bin/env php
<?php
declare(strict_types=1);

/**
 * Script de manutenção/retenção LGPD (máximo 14 meses de dados brutos de analytics).
 * Pode ser executado manualmente ou via cron mensal na Hostinger:
 *   0 3 1 * * php /caminho/portal-richard-react/bin/limpar-analytics.php
 */

require_once dirname(__DIR__) . '/config/config.php';

spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $file = APP_ROOT . '/src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use App\Repositories\AnalyticsRepository;

$months = isset($argv[1]) && is_numeric($argv[1]) ? (int)$argv[1] : 14;
$repo   = new AnalyticsRepository();
$res    = $repo->purgeOldRawData($months);

echo sprintf(
    "[%s] Retenção (%d meses) concluída: dedupe=%d, visitantes_brutos=%d, eventos_livro=%d, cliques_compra=%d\n",
    date('Y-m-d H:i:s'),
    $months,
    $res['dedupe_deleted'],
    $res['visitors_deleted'],
    $res['events_deleted'],
    $res['clicks_deleted']
);
