<?php
declare(strict_types=1);

namespace App\Models;

class Post
{
    public int $id;
    public int $categoryId;
    public ?int $adminId;
    public string $titulo;
    public string $slug;
    public ?string $descricao;
    public ?string $conteudo;
    public ?string $linkExterno;
    public ?string $imagem;
    public bool $destaque;
    public string $status;
    public ?string $publicarEm;
    public int $ordem;
    public string $createdAt;
    public string $updatedAt;

    /**
     * @param array<string, mixed> $data
     */
    public function __construct(array $data = [])
    {
        $this->id          = (int) ($data["id"] ?? 0);
        $this->categoryId  = (int) ($data["category_id"] ?? 0);
        $this->adminId     = isset($data["admin_id"]) ? (int) $data["admin_id"] : null;
        $this->titulo      = (string) ($data["titulo"] ?? "");
        $this->slug        = (string) ($data["slug"] ?? "");
        $this->descricao   = $data["descricao"] ?? null;
        $this->conteudo    = $data["conteudo"] ?? null;
        $this->linkExterno = $data["link_externo"] ?? null;
        $this->imagem      = $data["imagem"] ?? null;
        $this->destaque    = !empty($data["destaque"]);
        $this->status      = (string) ($data["status"] ?? "publicado");
        $this->publicarEm  = $data["publicar_em"] ?? null;
        $this->ordem       = (int) ($data["ordem"] ?? 0);
        $this->createdAt   = (string) ($data["created_at"] ?? "");
        $this->updatedAt   = (string) ($data["updated_at"] ?? "");
    }
}
