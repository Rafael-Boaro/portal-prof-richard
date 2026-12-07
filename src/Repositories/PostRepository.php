<?php
declare(strict_types=1);

namespace App\Repositories;

use App\Core\Database;
use App\Services\HtmlSanitizer;
use App\Services\SlugService;

class PostRepository
{
    protected Database $db;
    /** @var array<string, bool>|null */
    private ?array $columnCache = null;

    public function __construct()
    {
        $this->db = Database::getInstance();
    }

    private function hasColumn(string $name): bool
    {
        if ($this->columnCache === null) {
            $this->columnCache = [];
            try {
                $rows = $this->db->fetchAll("SHOW COLUMNS FROM posts");
                foreach ($rows as $r) {
                    if (!empty($r['Field'])) {
                        $this->columnCache[(string)$r['Field']] = true;
                    }
                }
            } catch (\Throwable) {
                $this->columnCache = [];
            }
        }
        return !empty($this->columnCache[$name]);
    }

    public static function normalizeImageUrl(?string $imagem): ?string
    {
        if ($imagem === null || trim($imagem) === '') {
            return null;
        }
        $img = trim($imagem);
        if (str_starts_with($img, 'arquivosIMG/')) {
            return '/assets/images/livros/' . basename($img);
        }
        if (str_starts_with($img, '/') || str_starts_with($img, 'http://') || str_starts_with($img, 'https://')) {
            return $img;
        }
        return '/' . ltrim($img, '/');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function byCategory(string $categorySlug, int $limit = 50): array
    {
        $limit = max(1, min(100, $limit));

        $sql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                FROM posts p
                JOIN categories c ON c.id = p.category_id
                WHERE c.slug = :categorySlug
                  AND (p.status = 'publicado'
                       OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
                ORDER BY p.ordem ASC, p.created_at DESC
                LIMIT {$limit}";

        $rows = $this->db->fetchAll($sql, [':categorySlug' => $categorySlug]);
        return $this->hydrateMany($rows);
    }

    /**
     * Livros marcados como destaque pelo admin, ordenados por `ordem ASC`.
     *
     * @return array<int, array<string, mixed>>
     */
    public function featuredBooks(int $limit = 8): array
    {
        $limit = max(1, min(24, $limit));

        $sql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                FROM posts p
                JOIN categories c ON c.id = p.category_id
                WHERE c.slug = 'livros'
                  AND p.destaque = 1
                  AND (p.status = 'publicado'
                       OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
                ORDER BY p.ordem ASC, p.created_at DESC
                LIMIT {$limit}";

        $rows = $this->db->fetchAll($sql);
        return $this->hydrateMany($rows);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function destaque(int $limit = 6): array
    {
        $limit = max(1, min(20, $limit));

        $sql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                FROM posts p
                JOIN categories c ON c.id = p.category_id
                WHERE p.destaque = 1
                  AND (p.status = 'publicado'
                       OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
                ORDER BY p.ordem ASC, p.created_at DESC
                LIMIT {$limit}";

        $rows = $this->db->fetchAll($sql);
        return $this->hydrateMany($rows);
    }

    /**
     * Busca um livro publicado pelo slug com navegação anterior/próximo e obras relacionadas.
     *
     * @return array{livro: array<string, mixed>, anterior: array<string, mixed>|null, proximo: array<string, mixed>|null, relacionados: array<int, array<string, mixed>>}|null
     */
    public function findBookWithNeighbors(string $slug): ?array
    {
        $allBooks = $this->byCategory('livros', 100);
        $index    = null;

        foreach ($allBooks as $i => $book) {
            if ((string)$book['slug'] === $slug) {
                $index = $i;
                break;
            }
        }

        if ($index === null) {
            return null;
        }

        $current  = $allBooks[$index];
        $anterior = $index > 0 ? $this->summarizeNeighbor($allBooks[$index - 1]) : null;
        $proximo  = $index < count($allBooks) - 1 ? $this->summarizeNeighbor($allBooks[$index + 1]) : null;

        $currentTagSlugs = array_map(
            static fn (array $t): string => (string)$t['slug'],
            $current['tags'] ?? []
        );

        $scored = [];
        foreach ($allBooks as $candidate) {
            if ((int)$candidate['id'] === (int)$current['id']) {
                continue;
            }
            $candTags = array_map(
                static fn (array $t): string => (string)$t['slug'],
                $candidate['tags'] ?? []
            );
            $overlap = count(array_intersect($currentTagSlugs, $candTags));
            $score   = ($overlap * 10) + (!empty($candidate['destaque']) ? 2 : 0);
            $scored[] = ['score' => $score, 'book' => $candidate];
        }

        usort(
            $scored,
            static fn (array $a, array $b): int => $b['score'] <=> $a['score']
                ?: ((int)$a['book']['ordem'] <=> (int)$b['book']['ordem'])
        );

        $relacionados = array_map(
            static fn (array $entry): array => $entry['book'],
            array_slice($scored, 0, 3)
        );

        return [
            'livro'        => $current,
            'anterior'     => $anterior,
            'proximo'      => $proximo,
            'relacionados' => $relacionados,
        ];
    }

    /**
     * @param array<string, mixed> $book
     * @return array<string, mixed>
     */
    private function summarizeNeighbor(array $book): array
    {
        return [
            'id'         => $book['id'],
            'titulo'     => $book['titulo'],
            'slug'       => $book['slug'],
            'imagem_url' => $book['imagem_url'] ?? null,
        ];
    }

    /**
     * Recomenda livros relacionados à série do Ensino Médio (1º, 2º ou 3º ano).
     *
     * @return array<int, array<string, mixed>>
     */
    public function recommendBooksForSerie(int $serie, int $limit = 3): array
    {
        $allBooks = $this->byCategory('livros', 100);
        if (empty($allBooks)) {
            return [];
        }

        $serieTag = "{$serie}-serie-em";
        $scored   = [];

        foreach ($allBooks as $book) {
            $tagSlugs = array_map(
                static fn (array $t): string => (string)$t['slug'],
                $book['tags'] ?? []
            );
            $score = 0;
            if (in_array($serieTag, $tagSlugs, true)) {
                $score += 30;
            }
            if ($serie === 3 && in_array('calculo-e-ga', $tagSlugs, true)) {
                $score += 10;
            }
            if (in_array('prova-paulista', $tagSlugs, true)) {
                $score += 12;
            }
            if (in_array('fisica', $tagSlugs, true)) {
                $score += 8;
            }
            if (in_array('software-maxima', $tagSlugs, true)) {
                $score += 5;
            }
            if (!empty($book['destaque'])) {
                $score += 3;
            }
            $scored[] = ['score' => $score, 'book' => $book];
        }

        usort(
            $scored,
            static fn (array $a, array $b): int => $b['score'] <=> $a['score']
                ?: ((int)$a['book']['ordem'] <=> (int)$b['book']['ordem'])
        );

        return array_map(
            static fn (array $item): array => $item['book'],
            array_slice($scored, 0, max(1, $limit))
        );
    }

    /**
     * Recomenda livros relacionados ao termo pesquisado na Busca (cross-sell contextual).
     *
     * @return array<int, array<string, mixed>>
     */
    public function recommendBooksForQuery(string $q, int $limit = 2): array
    {
        $allBooks = $this->byCategory('livros', 100);
        if (empty($allBooks)) {
            return [];
        }

        $low = mb_strtolower(trim($q));
        if ($low === '') {
            return array_slice($allBooks, 0, max(1, $limit));
        }

        $topicRules = [
            'fisica'          => ['cinem', 'dinâm', 'dinam', 'energia', 'eletro', 'resistor', 'força', 'forca', 'newton', 'física', 'fisica', 'mecânica', 'mecanica'],
            'calculo-e-ga'    => ['cálculo', 'calculo', 'derivad', 'integral', 'integrais', 'limite', 'vetor', 'analítica', 'analitica'],
            'software-maxima' => ['maxima', 'software', 'computac', 'gráfico', 'grafico', 'álgebra', 'algebra'],
            '1-serie-em'      => ['1º', '1ª', '1 ano', 'exponencial', 'logaritm', 'pa ', 'pg ', 'progressão', 'progressao'],
            '2-serie-em'      => ['2º', '2ª', '2 ano', 'trigonometr', 'triângulo', 'triangulo', 'matriz'],
            '3-serie-em'      => ['3º', '3ª', '3 ano', 'estatíst', 'estatist', 'espacial', 'enem'],
            'prova-paulista'  => ['prova paulista', 'provão', 'provao', 'vestibular', 'revisão', 'revisao', 'questões', 'questoes'],
            'matemagicas'     => ['matemágic', 'matemagic', 'truque', 'curiosidad', 'paradoxo'],
            'economia'        => ['pix', 'dinheiro', 'economia', 'inflação', 'inflacao', 'finanç', 'financ'],
        ];

        $matchedTags = [];
        foreach ($topicRules as $tagSlug => $keywords) {
            foreach ($keywords as $kw) {
                if (str_contains($low, $kw)) {
                    $matchedTags[$tagSlug] = true;
                    break;
                }
            }
        }

        $scored = [];
        foreach ($allBooks as $book) {
            $score    = 0;
            $titleLow = mb_strtolower((string)$book['titulo']);
            $descLow  = mb_strtolower((string)($book['descricao'] ?? ''));

            if (str_contains($titleLow, $low)) {
                $score += 35;
            }
            if ($descLow !== '' && str_contains($descLow, $low)) {
                $score += 18;
            }

            foreach ($book['tags'] ?? [] as $tag) {
                $slug = (string)$tag['slug'];
                if (isset($matchedTags[$slug])) {
                    $score += 22;
                }
            }

            if (!empty($book['destaque'])) {
                $score += 4;
            }
            if (!empty($book['links_compra'])) {
                $score += 2;
            }

            $scored[] = ['score' => $score, 'book' => $book];
        }

        usort(
            $scored,
            static fn (array $a, array $b): int => $b['score'] <=> $a['score']
                ?: ((int)$a['book']['ordem'] <=> (int)$b['book']['ordem'])
        );

        return array_map(
            static fn (array $item): array => $item['book'],
            array_slice($scored, 0, max(1, $limit))
        );
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug, a.nome AS autor_nome
             FROM posts p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN admins a ON a.id = p.admin_id
             WHERE p.id = :id
             LIMIT 1",
            [':id' => $id]
        );

        if (!$row) {
            return null;
        }
        $hydrated = $this->hydrateMany([$row]);
        return $hydrated[0];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findBySlug(string $slug): ?array
    {
        $row = $this->db->fetchOne(
            "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug, a.nome AS autor_nome
             FROM posts p
             LEFT JOIN categories c ON c.id = p.category_id
             LEFT JOIN admins a ON a.id = p.admin_id
             WHERE p.slug = :slug
             LIMIT 1",
            [':slug' => $slug]
        );

        if (!$row) {
            return null;
        }
        $hydrated = $this->hydrateMany([$row]);
        return $hydrated[0];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function search(string $q): array
    {
        $cleanQ = trim($q);
        if ($cleanQ === '') {
            return [];
        }

        $booleanTerms = $this->buildBooleanQuery($cleanQ);
        $like         = '%' . $cleanQ . '%';

        if ($booleanTerms !== '') {
            $sql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                    FROM posts p
                    LEFT JOIN categories c ON c.id = p.category_id
                    WHERE (p.status = 'publicado'
                           OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
                      AND (MATCH(p.titulo, p.descricao, p.conteudo) AGAINST(:q IN BOOLEAN MODE)
                         OR p.titulo LIKE :like1 OR p.descricao LIKE :like2)
                    ORDER BY (CASE WHEN c.slug = 'livros' THEN 0 ELSE 1 END) ASC, p.ordem ASC, p.created_at DESC
                    LIMIT 50";

            $rows = $this->db->fetchAll($sql, [
                ':q'     => $booleanTerms,
                ':like1' => $like,
                ':like2' => $like,
            ]);
        } else {
            $sql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                    FROM posts p
                    LEFT JOIN categories c ON c.id = p.category_id
                    WHERE (p.status = 'publicado'
                           OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
                      AND (p.titulo LIKE :like1 OR p.descricao LIKE :like2)
                    ORDER BY (CASE WHEN c.slug = 'livros' THEN 0 ELSE 1 END) ASC, p.ordem ASC, p.created_at DESC
                    LIMIT 50";

            $rows = $this->db->fetchAll($sql, [':like1' => $like, ':like2' => $like]);
        }

        return $this->hydrateMany($rows);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $columns = [
            'category_id', 'admin_id', 'titulo', 'slug', 'descricao',
            'conteudo', 'link_externo', 'imagem', 'destaque', 'status',
            'publicar_em', 'ordem',
        ];
        $placeholders = [
            ':category_id', ':admin_id', ':titulo', ':slug', ':descricao',
            ':conteudo', ':link_externo', ':imagem', ':destaque', ':status',
            ':publicar_em', ':ordem',
        ];
        $params = [
            ':category_id'  => (int)$data['category_id'],
            ':admin_id'     => !empty($data['admin_id']) ? (int)$data['admin_id'] : null,
            ':titulo'       => $data['titulo'],
            ':slug'         => $data['slug'],
            ':descricao'    => $data['descricao'] ?? null,
            ':conteudo'     => $data['conteudo'] ?? null,
            ':link_externo' => !empty($data['link_externo']) ? $data['link_externo'] : null,
            ':imagem'       => !empty($data['imagem']) ? $data['imagem'] : null,
            ':destaque'     => !empty($data['destaque']) ? 1 : 0,
            ':status'       => $data['status'] ?? 'publicado',
            ':publicar_em'  => !empty($data['publicar_em']) ? $data['publicar_em'] : null,
            ':ordem'        => (int)($data['ordem'] ?? 0),
        ];

        foreach ([
            'subtitulo', 'seo_title', 'seo_description', 'imagem_alt',
            'video_url', 'links_compra', 'formato',
            'isbn', 'editora', 'data_publicacao', 'num_paginas', 'preco', 'moeda',
        ] as $extraCol) {
            if ($this->hasColumn($extraCol)) {
                $columns[]               = $extraCol;
                $placeholders[]          = ':' . $extraCol;
                $params[':' . $extraCol] = array_key_exists($extraCol, $data) && $data[$extraCol] !== ''
                    ? $data[$extraCol]
                    : null;
            }
        }

        $colsSql = implode(', ', $columns) . ', created_at, updated_at';
        $valsSql = implode(', ', $placeholders) . ', NOW(), NOW()';

        $this->db->query("INSERT INTO posts ({$colsSql}) VALUES ({$valsSql})", $params);

        return (int)$this->db->lastInsertId();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(int $id, array $data): bool
    {
        $fields = [
            'category_id  = :category_id',
            'titulo       = :titulo',
            'slug         = :slug',
            'descricao    = :descricao',
            'conteudo     = :conteudo',
            'link_externo = :link_externo',
            'destaque     = :destaque',
            'status       = :status',
            'publicar_em  = :publicar_em',
            'ordem        = :ordem',
            'updated_at   = NOW()',
        ];

        $params = [
            ':id'           => $id,
            ':category_id'  => (int)$data['category_id'],
            ':titulo'       => $data['titulo'],
            ':slug'         => $data['slug'],
            ':descricao'    => $data['descricao'] ?? null,
            ':conteudo'     => $data['conteudo'] ?? null,
            ':link_externo' => !empty($data['link_externo']) ? $data['link_externo'] : null,
            ':destaque'     => !empty($data['destaque']) ? 1 : 0,
            ':status'       => $data['status'] ?? 'publicado',
            ':publicar_em'  => !empty($data['publicar_em']) ? $data['publicar_em'] : null,
            ':ordem'        => (int)($data['ordem'] ?? 0),
        ];

        foreach ([
            'subtitulo', 'seo_title', 'seo_description', 'imagem_alt',
            'video_url', 'links_compra', 'formato',
            'isbn', 'editora', 'data_publicacao', 'num_paginas', 'preco', 'moeda',
        ] as $extraCol) {
            if ($this->hasColumn($extraCol) && array_key_exists($extraCol, $data)) {
                $fields[]                = "{$extraCol} = :{$extraCol}";
                $params[':' . $extraCol] = $data[$extraCol] !== '' ? $data[$extraCol] : null;
            }
        }

        if (array_key_exists('imagem', $data)) {
            $fields[]          = 'imagem = :imagem';
            $params[':imagem'] = $data['imagem'];
        }

        $fieldsSql = implode(', ', $fields);
        $sql       = "UPDATE posts SET {$fieldsSql} WHERE id = :id";

        $stmt = $this->db->query($sql, $params);
        return $stmt->rowCount() >= 0;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->query('DELETE FROM posts WHERE id = :id', [':id' => $id]);
        return $stmt->rowCount() > 0;
    }

    /**
     * @param array{status?: string, category_id?: int, q?: string} $filters
     * @return array{items: array<int, array<string, mixed>>, total: int, page: int, perPage: int, totalPages: int}
     */
    public function paginate(int $page = 1, int $perPage = 20, array $filters = []): array
    {
        $page    = max(1, $page);
        $perPage = max(1, min(100, $perPage));
        $offset  = ($page - 1) * $perPage;

        $where  = ['1=1'];
        $params = [];

        if (!empty($filters['status'])) {
            $where[]           = 'p.status = :status';
            $params[':status'] = $filters['status'];
        }

        if (!empty($filters['category_id'])) {
            $where[]                = 'p.category_id = :category_id';
            $params[':category_id'] = (int)$filters['category_id'];
        }

        if (!empty($filters['q'])) {
            $likeQ         = '%' . trim($filters['q']) . '%';
            $where[]       = '(p.titulo LIKE :q1 OR p.descricao LIKE :q2)';
            $params[':q1'] = $likeQ;
            $params[':q2'] = $likeQ;
        }

        $whereClause = implode(' AND ', $where);

        $countSql = "SELECT COUNT(*) AS total
                     FROM posts p
                     LEFT JOIN categories c ON c.id = p.category_id
                     WHERE {$whereClause}";
        $total = (int)($this->db->fetchOne($countSql, $params)['total'] ?? 0);

        $itemsSql = "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
                     FROM posts p
                     LEFT JOIN categories c ON c.id = p.category_id
                     WHERE {$whereClause}
                     ORDER BY (CASE WHEN c.slug = 'livros' THEN 0 ELSE 1 END) ASC, p.ordem ASC, p.id DESC
                     LIMIT {$perPage} OFFSET {$offset}";
        $items = $this->hydrateMany($this->db->fetchAll($itemsSql, $params));

        return [
            'items'      => $items,
            'total'      => $total,
            'page'       => $page,
            'perPage'    => $perPage,
            'totalPages' => max(1, (int)ceil($total / $perPage)),
        ];
    }

    /**
     * Retorna todos os temas (tags) vinculados a livros publicados com metadados e contagem.
     *
     * @return array<int, array<string, mixed>>
     */
    public function allBookTagsWithMeta(): array
    {
        $sql = "SELECT t.id, t.nome, t.slug, t.descricao, t.seo_title, t.seo_description,
                       COUNT(DISTINCT p.id) AS livros_count,
                       MAX(p.updated_at) AS last_updated
                FROM tags t
                JOIN post_tag pt ON pt.tag_id = t.id
                JOIN posts p ON p.id = pt.post_id
                JOIN categories c ON c.id = p.category_id AND c.slug = 'livros'
                WHERE p.status = 'publicado'
                   OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW())
                GROUP BY t.id, t.nome, t.slug, t.descricao, t.seo_title, t.seo_description
                ORDER BY livros_count DESC, t.nome ASC";
        $rows = $this->db->fetchAll($sql);
        return array_map(static fn (array $r): array => [
            'id'              => (int)$r['id'],
            'nome'            => (string)$r['nome'],
            'slug'            => (string)$r['slug'],
            'descricao'       => isset($r['descricao']) && trim((string)$r['descricao']) !== '' ? (string)$r['descricao'] : null,
            'seo_title'       => isset($r['seo_title']) && trim((string)$r['seo_title']) !== '' ? (string)$r['seo_title'] : null,
            'seo_description' => isset($r['seo_description']) && trim((string)$r['seo_description']) !== '' ? (string)$r['seo_description'] : null,
            'livros_count'    => (int)$r['livros_count'],
            'last_updated'    => $r['last_updated'] ? (string)$r['last_updated'] : null,
        ], $rows);
    }

    /**
     * Busca um tema (tag) e todos os livros publicados associados a ele.
     *
     * @return array{tag: array<string, mixed>, livros: array<int, array<string, mixed>>}|null
     */
    public function findBooksByTagSlug(string $tagSlug): ?array
    {
        $tag = $this->db->fetchOne(
            'SELECT id, nome, slug, descricao, seo_title, seo_description FROM tags WHERE slug = :slug LIMIT 1',
            [':slug' => $tagSlug]
        );
        if (!$tag) {
            return null;
        }

        $rows = $this->db->fetchAll(
            "SELECT p.*, c.nome AS categoria_nome, c.slug AS categoria_slug
             FROM posts p
             JOIN categories c ON c.id = p.category_id AND c.slug = 'livros'
             JOIN post_tag pt ON pt.post_id = p.id
             WHERE pt.tag_id = :tagId
               AND (p.status = 'publicado'
                    OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))
             ORDER BY p.destaque DESC, p.ordem ASC, p.created_at DESC",
            [':tagId' => (int)$tag['id']]
        );

        return [
            'tag'    => [
                'id'              => (int)$tag['id'],
                'nome'            => (string)$tag['nome'],
                'slug'            => (string)$tag['slug'],
                'descricao'       => isset($tag['descricao']) && trim((string)$tag['descricao']) !== '' ? (string)$tag['descricao'] : null,
                'seo_title'       => isset($tag['seo_title']) && trim((string)$tag['seo_title']) !== '' ? (string)$tag['seo_title'] : null,
                'seo_description' => isset($tag['seo_description']) && trim((string)$tag['seo_description']) !== '' ? (string)$tag['seo_description'] : null,
            ],
            'livros' => $this->hydrateMany($rows),
        ];
    }

    /**
     * Atualiza descrição e SEO de uma tag temática no admin.
     *
     * @param array{descricao?: string|null, seo_title?: string|null, seo_description?: string|null} $data
     */
    public function updateTagMeta(int $tagId, array $data): bool
    {
        $stmt = $this->db->query(
            'UPDATE tags SET descricao = :desc, seo_title = :st, seo_description = :sd WHERE id = :id',
            [
                ':id'   => $tagId,
                ':desc' => !empty($data['descricao']) ? trim((string)$data['descricao']) : null,
                ':st'   => !empty($data['seo_title']) ? mb_substr(trim((string)$data['seo_title']), 0, 120) : null,
                ':sd'   => !empty($data['seo_description']) ? mb_substr(trim((string)$data['seo_description']), 0, 200) : null,
            ]
        );
        return $stmt->rowCount() >= 0;
    }

    public function latestUpdatedAt(?string $categorySlug = null): ?string
    {
        if ($categorySlug !== null) {
            $row = $this->db->fetchOne(
                "SELECT MAX(p.updated_at) AS latest
                 FROM posts p
                 JOIN categories c ON c.id = p.category_id
                 WHERE c.slug = :slug AND p.status = 'publicado'",
                [':slug' => $categorySlug]
            );
        } else {
            $row = $this->db->fetchOne(
                "SELECT MAX(updated_at) AS latest FROM posts WHERE status = 'publicado'"
            );
        }
        return !empty($row['latest']) ? (string)$row['latest'] : null;
    }

    public function countBooks(): int
    {
        $row = $this->db->fetchOne(
            "SELECT COUNT(*) AS total
             FROM posts p
             JOIN categories c ON c.id = p.category_id
             WHERE c.slug = 'livros'
               AND (p.status = 'publicado'
                    OR (p.status = 'agendado' AND p.publicar_em IS NOT NULL AND p.publicar_em <= NOW()))"
        );
        return (int)($row['total'] ?? 0);
    }

    public function countPublished(): int
    {
        $row = $this->db->fetchOne(
            "SELECT COUNT(*) AS total
             FROM posts
             WHERE status = 'publicado'
                OR (status = 'agendado' AND publicar_em IS NOT NULL AND publicar_em <= NOW())"
        );
        return (int)($row['total'] ?? 0);
    }

    public function countDrafts(): int
    {
        $row = $this->db->fetchOne("SELECT COUNT(*) AS total FROM posts WHERE status = 'rascunho'");
        return (int)($row['total'] ?? 0);
    }

    public function countTotal(): int
    {
        $row = $this->db->fetchOne('SELECT COUNT(*) AS total FROM posts');
        return (int)($row['total'] ?? 0);
    }

    /**
     * @return array<int, array{id: int, nome: string, slug: string}>
     */
    public function getTags(int $postId): array
    {
        $sql = "SELECT t.id, t.nome, t.slug
                FROM tags t
                JOIN post_tag pt ON pt.tag_id = t.id
                WHERE pt.post_id = :postId
                ORDER BY t.nome ASC";
        return $this->db->fetchAll($sql, [':postId' => $postId]);
    }

    /**
     * @param string[] $tags
     */
    public function syncTags(int $postId, array $tags): void
    {
        $this->db->query('DELETE FROM post_tag WHERE post_id = :postId', [':postId' => $postId]);

        foreach ($tags as $tagName) {
            $tagName = trim($tagName);
            if ($tagName === '') {
                continue;
            }

            $tagSlug = SlugService::generate($tagName);

            $tag = $this->db->fetchOne('SELECT id FROM tags WHERE slug = :slug LIMIT 1', [':slug' => $tagSlug]);
            if (!$tag) {
                $this->db->query(
                    'INSERT INTO tags (nome, slug) VALUES (:nome, :slug)',
                    [':nome' => $tagName, ':slug' => $tagSlug]
                );
                $tagId = (int)$this->db->lastInsertId();
            } else {
                $tagId = (int)$tag['id'];
            }

            $this->db->query(
                'INSERT IGNORE INTO post_tag (post_id, tag_id) VALUES (:postId, :tagId)',
                [':postId' => $postId, ':tagId' => $tagId]
            );
        }
    }

    /**
     * @param array<int, array<string, mixed>> $rows
     * @return array<int, array<string, mixed>>
     */
    private function hydrateMany(array $rows): array
    {
        if (empty($rows)) {
            return [];
        }

        $postIds = array_map(static fn (array $r): int => (int)$r['id'], $rows);
        $tagsMap = $this->getTagsForPosts($postIds);

        foreach ($rows as &$row) {
            $id                 = (int)$row['id'];
            $row['id']          = $id;
            $row['category_id'] = (int)$row['category_id'];
            $row['subtitulo']       = isset($row['subtitulo']) && trim((string)$row['subtitulo']) !== '' ? trim((string)$row['subtitulo']) : null;
            $row['seo_title']       = isset($row['seo_title']) && trim((string)$row['seo_title']) !== '' ? trim((string)$row['seo_title']) : null;
            $row['seo_description'] = isset($row['seo_description']) && trim((string)$row['seo_description']) !== '' ? trim((string)$row['seo_description']) : null;
            $row['imagem_alt']      = isset($row['imagem_alt']) && trim((string)$row['imagem_alt']) !== '' ? trim((string)$row['imagem_alt']) : null;
            $row['formato']         = isset($row['formato']) && trim((string)$row['formato']) !== '' ? trim((string)$row['formato']) : null;
            $row['isbn']            = isset($row['isbn']) && trim((string)$row['isbn']) !== '' ? trim((string)$row['isbn']) : null;
            $row['editora']         = isset($row['editora']) && trim((string)$row['editora']) !== '' ? trim((string)$row['editora']) : null;
            $row['data_publicacao'] = isset($row['data_publicacao']) && trim((string)$row['data_publicacao']) !== '' ? trim((string)$row['data_publicacao']) : null;
            $row['num_paginas']     = isset($row['num_paginas']) && $row['num_paginas'] !== null && (int)$row['num_paginas'] > 0 ? (int)$row['num_paginas'] : null;
            $row['preco']           = isset($row['preco']) && $row['preco'] !== null && $row['preco'] !== '' ? (float)$row['preco'] : null;
            $row['moeda']           = isset($row['moeda']) && trim((string)$row['moeda']) !== '' ? strtoupper(trim((string)$row['moeda'])) : 'BRL';
            $row['destaque']    = !empty($row['destaque']);
            $row['ordem']       = (int)($row['ordem'] ?? 0);
            $row['imagem_url']  = self::normalizeImageUrl($row['imagem'] ?? null);
            $row['tags']        = $tagsMap[$id] ?? [];

            // Garante sanitização de HTML no servidor em qualquer leitura (protege dangerouslySetInnerHTML)
            if (!empty($row['conteudo']) && is_string($row['conteudo']) && str_contains($row['conteudo'], '<')) {
                $row['conteudo'] = HtmlSanitizer::sanitize($row['conteudo']);
            }

            // Normaliza video_url (ou fallback caso link_externo legado seja YouTube)
            $videoUrl = isset($row['video_url']) && trim((string)$row['video_url']) !== ''
                ? trim((string)$row['video_url'])
                : null;
            if ($videoUrl === null && !empty($row['link_externo'])) {
                $ext = trim((string)$row['link_externo']);
                if (str_contains($ext, 'youtube.com') || str_contains($ext, 'youtu.be')) {
                    $videoUrl = $ext;
                }
            }
            $row['video_url'] = ($videoUrl !== null && HtmlSanitizer::isSafeUrl($videoUrl)) ? $videoUrl : null;

            // Normaliza N links de compra: apenas URLs HTTPS válidas vindas do banco
            $decodedLinks = [];
            if (!empty($row['links_compra']) && is_string($row['links_compra'])) {
                $parsed = json_decode($row['links_compra'], true);
                if (is_array($parsed)) {
                    foreach ($parsed as $lnk) {
                        if (!is_array($lnk)) {
                            continue;
                        }
                        $store = trim((string)($lnk['store'] ?? ''));
                        $url   = trim((string)($lnk['url'] ?? ''));
                        $label = trim((string)($lnk['label'] ?? $lnk['subtitle'] ?? ''));

                        if ($store !== '' && HtmlSanitizer::isHttpsUrl($url)) {
                            $decodedLinks[] = [
                                'store'    => $store,
                                'label'    => $label,
                                'subtitle' => $label,
                                'url'      => $url,
                            ];
                        }
                    }
                }
            }

            // Fallback estritamente para link_externo HTTPS direto do próprio banco (ex.: post antigo ainda sem JSON)
            if (
                empty($decodedLinks)
                && ($row['categoria_slug'] ?? '') === 'livros'
                && !empty($row['link_externo'])
            ) {
                $ext = trim((string)$row['link_externo']);
                $isVideo = str_contains($ext, 'youtube.com') || str_contains($ext, 'youtu.be');
                if (!$isVideo && HtmlSanitizer::isHttpsUrl($ext)) {
                    $storeName = str_contains(strtolower($ext), 'amazon.') ? 'Amazon Brasil' : 'Loja Oficial';
                    $decodedLinks[] = [
                        'store'    => $storeName,
                        'label'    => 'Comprar online',
                        'subtitle' => 'Comprar online',
                        'url'      => $ext,
                    ];
                }
            }

            $row['links_compra'] = $decodedLinks;
        }
        unset($row);

        return $rows;
    }

    /**
     * @param int[] $postIds
     * @return array<int, array<int, array{id: int, nome: string, slug: string}>>
     */
    private function getTagsForPosts(array $postIds): array
    {
        if (empty($postIds)) {
            return [];
        }
        $placeholders = implode(',', array_fill(0, count($postIds), '?'));
        $sql = "SELECT pt.post_id, t.id, t.nome, t.slug
                FROM post_tag pt
                JOIN tags t ON t.id = pt.tag_id
                WHERE pt.post_id IN ({$placeholders})
                ORDER BY t.nome ASC";
        $rows = $this->db->fetchAll($sql, array_values($postIds));
        $map  = [];
        foreach ($rows as $r) {
            $pid         = (int)$r['post_id'];
            $map[$pid][] = [
                'id'   => (int)$r['id'],
                'nome' => (string)$r['nome'],
                'slug' => (string)$r['slug'],
            ];
        }
        return $map;
    }

    private function buildBooleanQuery(string $raw): string
    {
        $words = preg_split('/[^\p{L}\p{N}]+/u', $raw, -1, PREG_SPLIT_NO_EMPTY);
        if (!$words) {
            return '';
        }
        $tokens = [];
        foreach (array_slice($words, 0, 8) as $w) {
            if (mb_strlen($w) >= 2) {
                $tokens[] = $w . '*';
            }
        }
        return implode(' ', $tokens);
    }
}
