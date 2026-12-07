<?php
declare(strict_types=1);

namespace App\Models;

class Attachment
{
    public int $id;
    public int $categoryId;
    public ?int $adminId;
    public string $nome;
    public string $slug;
    public ?string $descricao;
    public string $tipo;
    public string $filename;
    public string $mimeType;
    public ?int $tamanho;
    public int $downloads;
    public int $ordem;
    public string $createdAt;
    public string $updatedAt;

    /**
     * @param array<string, mixed> $data
     */
    public function __construct(array $data = [])
    {
        $this->id         = (int) ($data["id"] ?? 0);
        $this->categoryId = (int) ($data["category_id"] ?? 0);
        $this->adminId    = isset($data["admin_id"]) ? (int) $data["admin_id"] : null;
        $this->nome       = (string) ($data["nome"] ?? "");
        $this->slug       = (string) ($data["slug"] ?? "");
        $this->descricao  = $data["descricao"] ?? null;
        $this->tipo       = (string) ($data["tipo"] ?? "lista");
        $this->filename   = (string) ($data["filename"] ?? "");
        $this->mimeType   = (string) ($data["mime_type"] ?? "application/pdf");
        $this->tamanho    = isset($data["tamanho"]) ? (int) $data["tamanho"] : null;
        $this->downloads  = (int) ($data["downloads"] ?? 0);
        $this->ordem      = (int) ($data["ordem"] ?? 0);
        $this->createdAt  = (string) ($data["created_at"] ?? "");
        $this->updatedAt  = (string) ($data["updated_at"] ?? "");
    }
}
