<?php
declare(strict_types=1);

namespace App\Models;

class Setting
{
    public int $id;
    public string $chave;
    public ?string $valor;
    public ?string $descricao;
    public string $updatedAt;

    /**
     * @param array<string, mixed> $data
     */
    public function __construct(array $data = [])
    {
        $this->id        = (int) ($data["id"] ?? 0);
        $this->chave     = (string) ($data["chave"] ?? "");
        $this->valor     = $data["valor"] ?? null;
        $this->descricao = $data["descricao"] ?? null;
        $this->updatedAt = (string) ($data["updated_at"] ?? "");
    }
}
