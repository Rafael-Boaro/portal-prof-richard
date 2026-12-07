#!/usr/bin/env php
<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    echo "Este script só pode ser executado no terminal.\n";
    exit(1);
}

require_once dirname(__DIR__) . '/config/config.php';

$vendorAutoload = dirname(__DIR__) . '/vendor/autoload.php';
if (file_exists($vendorAutoload)) {
    require_once $vendorAutoload;
}

spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $file     = APP_ROOT . '/src/' . str_replace('\\', '/', $relative) . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

use App\Core\Database;
use App\Services\AuthService;

echo "=== Criação de Administrador ===\n\n";

echo "Nome: ";
$nome = trim((string)fgets(STDIN));
if ($nome === '') {
    echo "Nome não pode ser vazio.\n";
    exit(1);
}

echo "E-mail: ";
$email = strtolower(trim((string)fgets(STDIN)));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo "E-mail inválido.\n";
    exit(1);
}

function readPasswordSilently(string $prompt): string
{
    echo $prompt;
    if (PHP_OS_FAMILY !== 'Windows' && function_exists('shell_exec') && function_exists('posix_isatty') && posix_isatty(STDIN)) {
        shell_exec('stty -echo');
        $password = trim((string)fgets(STDIN));
        shell_exec('stty echo');
        echo "\n";
    } else {
        $password = trim((string)fgets(STDIN));
    }
    return $password;
}

$senha = readPasswordSilently("Senha (mínimo 12 caracteres, letras + números + especial): ");

$erros = [];
if (strlen($senha) < 12) {
    $erros[] = "Mínimo 12 caracteres";
}
if (!preg_match('/[A-Z]/', $senha)) {
    $erros[] = "Pelo menos 1 letra maiúscula";
}
if (!preg_match('/[a-z]/', $senha)) {
    $erros[] = "Pelo menos 1 letra minúscula";
}
if (!preg_match('/[0-9]/', $senha)) {
    $erros[] = "Pelo menos 1 número";
}
if (!preg_match('/[^A-Za-z0-9]/', $senha)) {
    $erros[] = "Pelo menos 1 caractere especial";
}

if (!empty($erros)) {
    echo "\nSenha fraca:\n";
    foreach ($erros as $e) {
        echo "  - $e\n";
    }
    exit(1);
}

$confirma = readPasswordSilently("Confirmar senha: ");
if ($senha !== $confirma) {
    echo "As senhas não coincidem.\n";
    exit(1);
}

$hash = AuthService::hashPassword($senha);

try {
    $pdo  = Database::getInstance()->getPdo();
    $stmt = $pdo->prepare("INSERT INTO admins (nome, email, senha, ativo) VALUES (:nome, :email, :senha, 1)");
    $stmt->execute([':nome' => $nome, ':email' => $email, ':senha' => $hash]);
    echo "\nAdmin criado com sucesso! ID: " . $pdo->lastInsertId() . "\n";
} catch (\PDOException $e) {
    if (str_contains($e->getMessage(), 'Duplicate') || str_contains($e->getMessage(), '1062')) {
        echo "\nErro: Este e-mail já está cadastrado.\n";
    } else {
        echo "\nErro ao criar admin: " . $e->getMessage() . "\n";
    }
    exit(1);
}
