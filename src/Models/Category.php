<?php
declare(strict_types=1);

namespace App\Models;

class Category
{
    public int $id;
    public string $nome;
    public string $slug;
    public string $tipo;
    public ?int $serie;
    public int $ordem;
    public string $createdAt;

    /**
     * @param array<string, mixed> $data
     */
    public function __construct(array $data = [])
    {
        $this->id        = (int) ($data["id"] ?? 0);
        $this->nome      = (string) ($data["nome"] ?? "");
        $this->slug      = (string) ($data["slug"] ?? "");
        $this->tipo      = (string) ($data["tipo"] ?? "disciplina");
        $this->serie     = isset($data["serie"]) ? (int) $data["serie"] : null;
        $this->ordem     = (int) ($data["ordem"] ?? 0);
        $this->createdAt = (string) ($data["created_at"] ?? "");
    }
}
