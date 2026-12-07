<?php
declare(strict_types=1);

namespace App\Models;

class Admin
{
    public int $id;
    public string $nome;
    public string $email;
    public string $senha;
    public bool $ativo;
    public string $createdAt;
    public string $updatedAt;

    /**
     * @param array<string, mixed> $data
     */
    public function __construct(array $data = [])
    {
        $this->id        = (int) ($data["id"] ?? 0);
        $this->nome      = (string) ($data["nome"] ?? "");
        $this->email     = (string) ($data["email"] ?? "");
        $this->senha     = (string) ($data["senha"] ?? "");
        $this->ativo     = !empty($data["ativo"]);
        $this->createdAt = (string) ($data["created_at"] ?? "");
        $this->updatedAt = (string) ($data["updated_at"] ?? "");
    }
}
