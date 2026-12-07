<?php
declare(strict_types=1);

use App\Controllers\Api\AdminAdminsController;
use App\Controllers\Api\AdminAnexosController;
use App\Controllers\Api\AdminAssistenteController;
use App\Controllers\Api\AdminAuthController;
use App\Controllers\Api\AdminCategoriasController;
use App\Controllers\Api\AdminConfiguracoesController;
use App\Controllers\Api\AdminDashboardController;
use App\Controllers\Api\AdminMensagensController;
use App\Controllers\Api\AdminPostsController;
use App\Controllers\Api\PublicApiController;
use App\Controllers\DownloadController;
use App\Controllers\SeoController;

$ap = ADMIN_PATH;

// ============================================================
// SEO Dinâmico (Sitemap XML & Robots.txt sem expor ADMIN_PATH)
// ============================================================
$router->get('/sitemap.xml', [SeoController::class, 'sitemap']);
$router->get('/robots.txt', [SeoController::class, 'robots']);

// ============================================================
// API Pública (consumida pela SPA React)
// ============================================================
$router->get('/api/public/bootstrap', [PublicApiController::class, 'bootstrap']);
$router->get('/api/public/home', [PublicApiController::class, 'home']);
$router->get('/api/public/ensino-medio', [PublicApiController::class, 'ensinoMedio']);
$router->get('/api/public/livros', [PublicApiController::class, 'livros']);
$router->get('/api/public/livros/tema/{slug}', [PublicApiController::class, 'livroTema']);
$router->get('/api/public/livros/{slug}', [PublicApiController::class, 'livroDetalhe']);
$router->get('/api/public/materiais/{slug}', [PublicApiController::class, 'materialDetalhe']);
$router->get('/api/public/curiosidades', [PublicApiController::class, 'curiosidades']);
$router->get('/api/public/busca', [PublicApiController::class, 'busca']);
$router->post('/api/public/contato', [PublicApiController::class, 'contato']);
$router->post('/api/public/cliques-compra', [PublicApiController::class, 'registrarCliqueCompra']);
$router->post('/api/public/visita', [PublicApiController::class, 'registrarVisita']);
$router->post('/api/public/eventos-livro', [PublicApiController::class, 'registrarEventoLivro']);
$router->get('/api/public/assistente/config', [PublicApiController::class, 'assistenteConfig']);
$router->post('/api/public/assistente', [PublicApiController::class, 'assistenteMensagem']);

// ============================================================
// Downloads seguros de PDFs (fora do webroot em storage/pdfs)
// ============================================================
$router->get('/download/{tipo}/{id}', [DownloadController::class, 'serve']);

// ============================================================
// Redirecionamentos 301 de URLs antigas (preservação de SEO)
// ============================================================
$router->redirect('/Tcc_Prof_richard/HomePage/index.php', '/', 301);
$router->redirect('/Tcc_Prof_richard/Ensino_Medio/index_ensino_medio.php', '/ensino-medio', 301);
$router->redirect('/Tcc_Prof_richard/Ensino_Médio/index_ensino_medio.php', '/ensino-medio', 301);
$router->redirect('/Tcc_Prof_richard/Curiosidades/index_curiosidades.php', '/curiosidades', 301);
$router->redirect('/Tcc_Prof_richard/tccSobreMim/index_sobreMim.php', '/sobre', 301);

// ============================================================
// API Administrativa Discreta (/api/{ADMIN_PATH}/...)
// ============================================================
$router->get("/api/$ap/session", [AdminAuthController::class, 'session']);
$router->post("/api/$ap/login", [AdminAuthController::class, 'login']);
$router->post("/api/$ap/logout", [AdminAuthController::class, 'logout']);

$router->get("/api/$ap/dashboard", [AdminDashboardController::class, 'index']);
$router->get("/api/$ap/dashboard/exportar-csv", [AdminDashboardController::class, 'exportCsv']);

// CRUD Posts
$router->get("/api/$ap/posts", [AdminPostsController::class, 'index']);
$router->post("/api/$ap/posts", [AdminPostsController::class, 'store']);
$router->get("/api/$ap/posts/{id}", [AdminPostsController::class, 'show']);
$router->post("/api/$ap/posts/{id}/atualizar", [AdminPostsController::class, 'update']);
$router->post("/api/$ap/posts/{id}/excluir", [AdminPostsController::class, 'destroy']);

// CRUD Categorias
$router->get("/api/$ap/categorias", [AdminCategoriasController::class, 'index']);
$router->post("/api/$ap/categorias", [AdminCategoriasController::class, 'store']);
$router->post("/api/$ap/categorias/{id}/atualizar", [AdminCategoriasController::class, 'update']);
$router->post("/api/$ap/categorias/{id}/excluir", [AdminCategoriasController::class, 'destroy']);

// CRUD Anexos (PDFs)
$router->get("/api/$ap/anexos", [AdminAnexosController::class, 'index']);
$router->post("/api/$ap/anexos", [AdminAnexosController::class, 'store']);
$router->post("/api/$ap/anexos/{id}/atualizar", [AdminAnexosController::class, 'update']);
$router->post("/api/$ap/anexos/{id}/excluir", [AdminAnexosController::class, 'destroy']);

// Gestão Administradores
$router->get("/api/$ap/admins", [AdminAdminsController::class, 'index']);
$router->post("/api/$ap/admins", [AdminAdminsController::class, 'store']);
$router->post("/api/$ap/admins/{id}/toggle-ativo", [AdminAdminsController::class, 'toggleActive']);
$router->post("/api/$ap/admins/{id}/senha", [AdminAdminsController::class, 'changePassword']);

// Mensagens de Contato
$router->get("/api/$ap/mensagens", [AdminMensagensController::class, 'index']);
$router->post("/api/$ap/mensagens/{id}/lida", [AdminMensagensController::class, 'toggleRead']);
$router->post("/api/$ap/mensagens/{id}/excluir", [AdminMensagensController::class, 'destroy']);

// Configurações de SEO e Temas
$router->get("/api/$ap/configuracoes", [AdminConfiguracoesController::class, 'index']);
$router->post("/api/$ap/configuracoes", [AdminConfiguracoesController::class, 'update']);
$router->post("/api/$ap/configuracoes/temas/{id}", [AdminConfiguracoesController::class, 'updateTema']);

// Assistente do Prof. Richard (FAQ, configurações, perguntas sem resposta e métricas)
$router->get("/api/$ap/assistente", [AdminAssistenteController::class, 'index']);
$router->post("/api/$ap/assistente/config", [AdminAssistenteController::class, 'updateConfig']);
$router->post("/api/$ap/assistente/faqs", [AdminAssistenteController::class, 'storeFaq']);
$router->post("/api/$ap/assistente/faqs/{id}/atualizar", [AdminAssistenteController::class, 'updateFaq']);
$router->post("/api/$ap/assistente/faqs/{id}/excluir", [AdminAssistenteController::class, 'destroyFaq']);
$router->post("/api/$ap/assistente/testar", [AdminAssistenteController::class, 'testar']);
