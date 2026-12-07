<?php
declare(strict_types=1);

namespace App\Services\Bot;

/**
 * Monta respostas estruturadas em JSON (curtas, amigáveis, em primeira pessoa,
 * sem fingir ser humano e sempre citando a fonte real do portal).
 */
class ResponseBuilder
{
    /**
     * @param array<int, array<string, mixed>> $books
     * @param array<int, array{label: string, mensagem: string, estado?: array<string, mixed>}> $chips
     * @return array<string, mixed>
     */
    public function books(
        string $texto,
        array $books,
        string $intent,
        float $confidence,
        array $chips = [],
        ?string $buscaQuery = null
    ): array {
        $items   = array_map([$this, 'formatBookItem'], $books);
        $postIds = array_map(static fn (array $b): int => (int)$b['id'], $books);
        $first   = $books[0] ?? null;

        return [
            'tipo'       => 'livros',
            'texto'      => $texto,
            'itens'      => $items,
            'chips'      => !empty($chips) ? $chips : $this->defaultBookChips(),
            'confianca'  => round($confidence, 3),
            'intencao'   => $intent,
            'respondida' => true,
            'fonte'      => $first
                ? ['label' => (string)$first['titulo'], 'url' => '/livros/' . rawurlencode((string)$first['slug'])]
                : ['label' => 'Vitrine de Livros', 'url' => '/livros'],
            'busca_url'  => $buscaQuery ? '/busca?q=' . rawurlencode($buscaQuery) : '/livros',
            'post_ids'   => $postIds,
        ];
    }

    /**
     * @param array<int, array<string, mixed>> $materials
     * @param array<int, array{label: string, mensagem: string, estado?: array<string, mixed>}> $chips
     * @return array<string, mixed>
     */
    public function materials(
        string $texto,
        array $materials,
        string $intent,
        float $confidence,
        ?int $serie = null,
        array $chips = [],
        ?string $buscaQuery = null
    ): array {
        $items = array_map([$this, 'formatMaterialItem'], $materials);
        $url   = $serie !== null ? '/ensino-medio?serie=' . $serie : '/ensino-medio';

        return [
            'tipo'       => 'materiais',
            'texto'      => $texto,
            'itens'      => $items,
            'chips'      => !empty($chips) ? $chips : [
                ['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?'],
                ['label' => '1º Ano EM', 'mensagem' => 'Materiais em PDF do 1º ano'],
                ['label' => '2º Ano EM', 'mensagem' => 'Materiais em PDF do 2º ano'],
                ['label' => '3º Ano EM', 'mensagem' => 'Materiais em PDF do 3º ano'],
            ],
            'confianca'  => round($confidence, 3),
            'intencao'   => $intent,
            'respondida' => true,
            'fonte'      => ['label' => $serie ? "Materiais do {$serie}º Ano" : 'Materiais do Ensino Médio', 'url' => $url],
            'busca_url'  => $buscaQuery ? '/busca?q=' . rawurlencode($buscaQuery) : $url,
            'post_ids'   => [],
        ];
    }

    /**
     * @param array<string, mixed> $faq
     * @return array<string, mixed>
     */
    public function faq(array $faq, float $confidence, string $intent = 'faq'): array
    {
        $plain = trim(html_entity_decode(strip_tags((string)$faq['resposta']), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        $fonte = !empty($faq['link_url'])
            ? ['label' => (string)($faq['link_label'] ?: 'Abrir página relacionada'), 'url' => (string)$faq['link_url']]
            : ['label' => 'Base de Ajuda do Portal', 'url' => '/busca'];

        return [
            'tipo'       => 'faq',
            'texto'      => $plain,
            'html'       => (string)$faq['resposta'],
            'itens'      => [[
                'tipo'       => 'faq',
                'id'         => (int)$faq['id'],
                'pergunta'   => (string)$faq['pergunta'],
                'link_label' => $fonte['label'],
                'link_url'   => $fonte['url'],
            ]],
            'chips'      => [
                ['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?'],
                ['label' => 'Ver materiais em PDF', 'mensagem' => 'Quero listas de exercícios em PDF'],
                ['label' => 'Falar com o professor', 'mensagem' => 'Como falar com o professor?'],
            ],
            'confianca'  => round($confidence, 3),
            'intencao'   => $intent,
            'respondida' => true,
            'fonte'      => $fonte,
            'post_ids'   => [],
        ];
    }

    /**
     * @param array<int, array{label: string, mensagem: string, estado?: array<string, mixed>}> $chips
     * @param array<string, mixed>|null $estado
     * @return array<string, mixed>
     */
    public function text(
        string $texto,
        string $intent,
        float $confidence,
        array $chips = [],
        ?array $fonte = null,
        ?array $estado = null,
        string $tipo = 'texto',
        bool $respondida = true
    ): array {
        return [
            'tipo'       => $tipo,
            'texto'      => $texto,
            'itens'      => [],
            'chips'      => $chips,
            'confianca'  => round($confidence, 3),
            'intencao'   => $intent,
            'respondida' => $respondida,
            'fonte'      => $fonte,
            'estado'     => $estado,
            'post_ids'   => [],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function contact(string $texto, float $confidence = 0.90): array
    {
        return [
            'tipo'       => 'contato',
            'texto'      => $texto,
            'itens'      => [[
                'tipo'       => 'link',
                'titulo'     => 'Formulário de Contato',
                'descricao'  => 'Envie sua dúvida, sugestão ou convite diretamente ao Prof. Me. Richard.',
                'url'        => '/contato',
                'cta_label'  => 'Ir para Contato',
            ]],
            'chips'      => [
                ['label' => 'Ver livros do professor', 'mensagem' => 'Onde comprar os livros do professor?'],
                ['label' => 'Listas de exercícios em PDF', 'mensagem' => 'Quero listas de exercícios em PDF'],
            ],
            'confianca'  => round($confidence, 3),
            'intencao'   => 'contato',
            'respondida' => true,
            'fonte'      => ['label' => 'Página de Contato', 'url' => '/contato'],
            'post_ids'   => [],
        ];
    }

    /**
     * Fallback honesto quando a pergunta está fora de escopo ou abaixo do limiar de confiança.
     *
     * @param array<int, array<string, mixed>> $relatedItems
     * @return array<string, mixed>
     */
    public function outOfScope(
        string $texto,
        float $confidence = 0.0,
        string $intent = 'fora_escopo',
        ?string $buscaQuery = null,
        array $relatedItems = [],
        string $relatedType = 'fora_escopo'
    ): array {
        return [
            'tipo'       => $relatedType,
            'texto'      => $texto,
            'itens'      => $relatedItems,
            'chips'      => [
                ['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?'],
                ['label' => 'Listas e PDFs do Ensino Médio', 'mensagem' => 'Quero listas de exercícios em PDF'],
                ['label' => 'Onde comprar os livros', 'mensagem' => 'Onde comprar os livros do professor?'],
                ['label' => 'Falar com o professor', 'mensagem' => 'Como falar com o professor?'],
            ],
            'confianca'  => round($confidence, 3),
            'intencao'   => $intent,
            'respondida' => false,
            'fonte'      => ['label' => 'Página de Contato', 'url' => '/contato'],
            'busca_url'  => $buscaQuery ? '/busca?q=' . rawurlencode($buscaQuery) : null,
            'post_ids'   => [],
        ];
    }

    /**
     * @param array<string, mixed> $book
     * @return array<string, mixed>
     */
    public function formatBookItem(array $book): array
    {
        return [
            'tipo'         => 'livro',
            'id'           => (int)$book['id'],
            'titulo'       => (string)$book['titulo'],
            'subtitulo'    => $book['subtitulo'] ?? null,
            'slug'         => (string)$book['slug'],
            'url'          => '/livros/' . rawurlencode((string)$book['slug']),
            'imagem_url'   => $book['imagem_url'] ?? null,
            'formato'      => $book['formato'] ?? null,
            'destaque'     => !empty($book['destaque']),
            'links_compra' => is_array($book['links_compra'] ?? null) ? $book['links_compra'] : [],
            'tags'         => is_array($book['tags'] ?? null) ? $book['tags'] : [],
        ];
    }

    /**
     * @param array<string, mixed> $att
     * @return array<string, mixed>
     */
    public function formatMaterialItem(array $att): array
    {
        return [
            'tipo'            => 'material',
            'id'              => (int)$att['id'],
            'nome'            => (string)$att['nome'],
            'slug'            => $att['slug'] ?? null,
            'material_tipo'   => (string)($att['tipo'] ?? 'lista'),
            'categoria_nome'  => (string)($att['categoria_nome'] ?? 'Ensino Médio'),
            'categoria_serie' => isset($att['categoria_serie']) ? (int)$att['categoria_serie'] : null,
            'tamanho_bytes'   => (int)($att['tamanho_bytes'] ?? 0),
            'download_url'    => (string)($att['download_url'] ?? ('/download/' . ($att['tipo'] ?? 'lista') . '/' . (int)$att['id'])),
            'preview_url'     => (string)($att['preview_url'] ?? ('/download/' . ($att['tipo'] ?? 'lista') . '/' . (int)$att['id'] . '?inline=1')),
            'pagina_url'      => !empty($att['slug']) ? '/materiais/' . rawurlencode((string)$att['slug']) : '/ensino-medio',
        ];
    }

    /**
     * @return array<int, array{label: string, mensagem: string}>
     */
    private function defaultBookChips(): array
    {
        return [
            ['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?'],
            ['label' => 'Listas de exercícios em PDF', 'mensagem' => 'Quero listas de exercícios em PDF'],
            ['label' => 'Falar com o professor', 'mensagem' => 'Como falar com o professor?'],
        ];
    }
}
