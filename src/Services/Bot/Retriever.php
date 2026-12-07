<?php
declare(strict_types=1);

namespace App\Services\Bot;

use App\Repositories\AttachmentRepository;
use App\Repositories\BotRepository;
use App\Repositories\PostRepository;

/**
 * Recuperador de conteúdo real do sistema (livros, PDFs, curiosidades e FAQs).
 * Usa cache curto de 5 minutos em storage/cache/ para responder em < 300 ms
 * mesmo em hospedagem compartilhada.
 */
class Retriever
{
    private BotRepository $botRepo;
    private PostRepository $postRepo;
    private AttachmentRepository $attachRepo;

    /** @var array<string, mixed>|null */
    private ?array $memoryCatalog = null;

    public function __construct(
        ?BotRepository $botRepo = null,
        ?PostRepository $postRepo = null,
        ?AttachmentRepository $attachRepo = null
    ) {
        $this->botRepo    = $botRepo ?? new BotRepository();
        $this->postRepo   = $postRepo ?? new PostRepository();
        $this->attachRepo = $attachRepo ?? new AttachmentRepository();
    }

    /**
     * Carrega catálogo consolidado (livros, curiosidades, PDFs e FAQs) com cache de 5 minutos.
     *
     * @return array{
     *   livros: array<int, array<string, mixed>>,
     *   curiosidades: array<int, array<string, mixed>>,
     *   anexos: array<int, array<string, mixed>>,
     *   faqs: array<int, array<string, mixed>>
     * }
     */
    public function getCatalog(): array
    {
        if ($this->memoryCatalog !== null) {
            return $this->memoryCatalog;
        }

        $cachePath = $this->botRepo->getCatalogCachePath();
        if (is_file($cachePath) && (time() - (int)@filemtime($cachePath)) < BotRepository::catalogCacheTtl()) {
            $raw = @file_get_contents($cachePath);
            if ($raw !== false) {
                $decoded = json_decode($raw, true);
                if (is_array($decoded) && isset($decoded['livros'], $decoded['anexos'], $decoded['faqs'])) {
                    $this->memoryCatalog = $decoded;
                    return $this->memoryCatalog;
                }
            }
        }

        $livros       = $this->postRepo->byCategory('livros', 100);
        $curiosidades = $this->postRepo->byCategory('curiosidades', 50);
        $anexos       = [];
        for ($s = 1; $s <= 3; $s++) {
            foreach ($this->attachRepo->bySerieStructured($s) as $group) {
                foreach (['lista', 'teorico', 'outro'] as $tipo) {
                    foreach ($group[$tipo] ?? [] as $att) {
                        $att['categoria_serie'] = $s;
                        $anexos[]               = $att;
                    }
                }
            }
        }
        $faqs = $this->botRepo->listActiveFaqs();

        $catalog = [
            'livros'       => $livros,
            'curiosidades' => $curiosidades,
            'anexos'       => $anexos,
            'faqs'         => $faqs,
        ];

        @file_put_contents($cachePath, json_encode($catalog, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        $this->memoryCatalog = $catalog;
        return $catalog;
    }

    /**
     * Busca a melhor FAQ ativa combinando FULLTEXT + sobreposição de tokens/sinônimos.
     *
     * @param array<int, string> $tokens
     * @return array{faq: array<string, mixed>, score: float}|null
     */
    public function findBestFaq(string $rawQuery, array $tokens): ?array
    {
        $catalog = $this->getCatalog();
        $faqs    = $catalog['faqs'];
        if (empty($faqs) || empty($tokens)) {
            return null;
        }

        $synonyms = TextNormalizer::expandSynonyms($tokens);
        $ftQuery  = TextNormalizer::buildBooleanQuery($rawQuery);
        $ftScores = $ftQuery !== '' ? $this->botRepo->searchFaqFulltextScores($ftQuery) : [];

        $best = null;
        foreach ($faqs as $faq) {
            $haystackText = $faq['pergunta'] . ' ' . $faq['palavras_chave'] . ' ' . $faq['sinonimos'];
            $faqTokens    = TextNormalizer::tokenize($haystackText, true);
            $qTokens      = TextNormalizer::tokenize((string)$faq['pergunta'], true);

            if (empty($faqTokens)) {
                continue;
            }

            $directHits  = 0;
            $titleHits   = 0;
            $synonymHits = 0;

            foreach ($tokens as $t) {
                if ($this->tokenMatchesList($t, $faqTokens)) {
                    $directHits++;
                }
                if ($this->tokenMatchesList($t, $qTokens)) {
                    $titleHits++;
                }
            }

            foreach ($synonyms as $syn) {
                if ($this->tokenMatchesList($syn, $faqTokens)) {
                    $synonymHits++;
                }
            }

            $tokenRatio = $directHits / max(1, count($tokens));
            $titleRatio = $titleHits / max(1, count($tokens));
            $ftBonus    = isset($ftScores[(int)$faq['id']]) ? min(0.28, $ftScores[(int)$faq['id']] * 0.12) : 0.0;
            $synBonus   = min(0.18, $synonymHits * 0.06);
            $multiBonus = $directHits >= 3 ? 0.22 : ($directHits === 2 ? 0.10 : 0.0);

            $score = ($tokenRatio * 0.55) + ($titleRatio * 0.25) + $ftBonus + $synBonus + $multiBonus;
            $score = min(1.0, round($score, 3));

            if ($directHits === 0 && $ftBonus === 0.0) {
                continue;
            }

            if ($best === null || $score > $best['score']) {
                $best = ['faq' => $faq, 'score' => $score];
            }
        }

        return $best;
    }

    /**
     * Busca livros reais do catálogo com pontuação de relevância (0..1).
     *
     * @param array<int, string> $tokens
     * @return array{items: array<int, array<string, mixed>>, score: float}
     */
    public function searchBooks(string $rawQuery, array $tokens, ?int $serie = null, int $limit = 3): array
    {
        $catalog  = $this->getCatalog();
        $livros   = $catalog['livros'];
        if (empty($livros)) {
            return ['items' => [], 'score' => 0.0];
        }

        $synonyms     = TextNormalizer::expandSynonyms($tokens);
        $normQuery    = TextNormalizer::normalize($rawQuery);
        $genericWords = ['livro', 'obra', 'ebook', 'kindle', 'comprar', 'adquirir', 'loja', 'amazon', 'catalogo', 'vitrine', 'professor', 'richard', 'preco', 'valor', 'frete', 'desconto', 'estoque'];
        $topicTokens  = array_values(array_diff($tokens, $genericWords));

        // Se o usuário pediu livros sem especificar tema nem série (ex: "onde comprar os livros")
        if (empty($topicTokens) && $serie === null) {
            $featured = array_values(array_filter($livros, static fn (array $b): bool => !empty($b['destaque'])));
            $picked   = !empty($featured) ? array_slice($featured, 0, $limit) : array_slice($livros, 0, $limit);
            return ['items' => $picked, 'score' => 0.75];
        }

        // Usa também a busca FULLTEXT do PostRepository para reforçar a pontuação
        $ftIds = [];
        if ($normQuery !== '') {
            try {
                foreach ($this->postRepo->search($rawQuery) as $p) {
                    if (($p['categoria_slug'] ?? '') === 'livros') {
                        $ftIds[(int)$p['id']] = true;
                    }
                }
            } catch (\Throwable) {
                // fallback silencioso para pontuação em memória
            }
        }

        $scored = [];
        foreach ($livros as $book) {
            $titleNorm  = TextNormalizer::normalize((string)$book['titulo']);
            $subNorm    = TextNormalizer::normalize((string)($book['subtitulo'] ?? ''));
            $descNorm   = TextNormalizer::normalize((string)($book['descricao'] ?? ''));
            $tagSlugs   = array_map(static fn (array $t): string => (string)$t['slug'], $book['tags'] ?? []);
            $tagNames   = array_map(static fn (array $t): string => TextNormalizer::normalize((string)$t['nome']), $book['tags'] ?? []);

            $titleTokens = TextNormalizer::tokenize($titleNorm . ' ' . $subNorm, true);
            $allTokens   = TextNormalizer::tokenize($titleNorm . ' ' . $subNorm . ' ' . $descNorm . ' ' . implode(' ', $tagNames), true);

            $titleHits = 0;
            $bodyHits  = 0;
            $synHits   = 0;

            foreach ($topicTokens as $t) {
                if ($this->tokenMatchesList($t, $titleTokens)) {
                    $titleHits++;
                } elseif ($this->tokenMatchesList($t, $allTokens)) {
                    $bodyHits++;
                }
            }

            foreach ($synonyms as $syn) {
                if (!in_array($syn, $genericWords, true) && $this->tokenMatchesList($syn, $allTokens)) {
                    $synHits++;
                }
            }

            $serieBonus = 0.0;
            if ($serie !== null) {
                $wantedTag = $serie . '-serie-em';
                if (in_array($wantedTag, $tagSlugs, true)) {
                    $serieBonus = 0.45;
                } elseif (in_array('prova-paulista', $tagSlugs, true)) {
                    $serieBonus = 0.22;
                }
            }

            $denom      = max(1, count($topicTokens));
            $score      = 0.0;
            if (!empty($topicTokens)) {
                $score += ($titleHits / $denom) * 0.62;
                $score += ($bodyHits / $denom) * 0.34;
                $score += min(0.22, $synHits * 0.08);
            }
            $score += $serieBonus;

            if (isset($ftIds[(int)$book['id']])) {
                $score += 0.22;
            }
            if (!empty($book['destaque']) && $score > 0.0) {
                $score += 0.04;
            }

            $score = min(1.0, round($score, 3));
            if ($score > 0.15) {
                $scored[] = ['score' => $score, 'book' => $book];
            }
        }

        usort($scored, static fn (array $a, array $b): int => $b['score'] <=> $a['score'] ?: ((int)$a['book']['ordem'] <=> (int)$b['book']['ordem']));

        if (empty($scored) && $serie !== null) {
            $fallback = $this->postRepo->recommendBooksForSerie($serie, $limit);
            return ['items' => $fallback, 'score' => !empty($fallback) ? 0.65 : 0.0];
        }

        $topScore = !empty($scored) ? (float)$scored[0]['score'] : 0.0;
        $items    = array_map(static fn (array $s): array => $s['book'], array_slice($scored, 0, $limit));

        return ['items' => $items, 'score' => $topScore];
    }

    /**
     * Busca materiais em PDF reais (listas de exercícios e resumos teóricos).
     *
     * @param array<int, string> $tokens
     * @return array{items: array<int, array<string, mixed>>, score: float}
     */
    public function searchMaterials(string $rawQuery, array $tokens, ?int $serie = null, int $limit = 4): array
    {
        $catalog = $this->getCatalog();
        $anexos  = $catalog['anexos'];
        if (empty($anexos)) {
            return ['items' => [], 'score' => 0.0];
        }

        $genericWords = ['pdf', 'lista', 'exercicio', 'apostila', 'material', 'teorico', 'teoria', 'resumo', 'revisao', 'download', 'baixar', 'ensino', 'medio', 'ano', 'serie', '1', '2', '3'];
        $topicTokens  = array_values(array_diff($tokens, $genericWords));
        $synonyms     = TextNormalizer::expandSynonyms($topicTokens);

        // Pedido genérico de materiais/PDFs sem tema nem série específica: retorna os mais baixados
        if (empty($topicTokens) && $serie === null) {
            $sorted = $anexos;
            usort($sorted, static fn (array $a, array $b): int => ((int)($b['downloads'] ?? 0)) <=> ((int)($a['downloads'] ?? 0)));
            return ['items' => array_slice($sorted, 0, $limit), 'score' => 0.72];
        }

        $wantTipo = null;
        $normQ    = TextNormalizer::normalize($rawQuery);
        if (preg_match('/\b(teorico|teoria|resumo|apostila)\b/', $normQ) && !preg_match('/\b(lista|exercicio)\b/', $normQ)) {
            $wantTipo = 'teorico';
        } elseif (preg_match('/\b(lista|exercicio)\b/', $normQ) && !preg_match('/\b(teorico|teoria|resumo)\b/', $normQ)) {
            $wantTipo = 'lista';
        }

        // Busca FULLTEXT do AttachmentRepository
        $ftIds = [];
        if (!empty($topicTokens)) {
            try {
                foreach ($this->attachRepo->search(implode(' ', $topicTokens)) as $att) {
                    $ftIds[(int)$att['id']] = true;
                }
            } catch (\Throwable) {
                // segue com pontuação em memória
            }
        }

        $scored = [];
        foreach ($anexos as $att) {
            $attSerie = isset($att['categoria_serie']) ? (int)$att['categoria_serie'] : null;
            if ($serie !== null && $attSerie !== null && $attSerie !== $serie && empty($topicTokens)) {
                continue;
            }

            $nameNorm  = TextNormalizer::normalize((string)$att['nome']);
            $catNorm   = TextNormalizer::normalize((string)($att['categoria_nome'] ?? ''));
            $descNorm  = TextNormalizer::normalize((string)($att['descricao'] ?? ''));
            $attTokens = TextNormalizer::tokenize($nameNorm . ' ' . $catNorm . ' ' . $descNorm, true);

            $hits    = 0;
            $synHits = 0;
            foreach ($topicTokens as $t) {
                if ($this->tokenMatchesList($t, $attTokens)) {
                    $hits++;
                }
            }
            foreach ($synonyms as $syn) {
                if ($this->tokenMatchesList($syn, $attTokens)) {
                    $synHits++;
                }
            }

            $score = 0.0;
            if (!empty($topicTokens)) {
                $score += ($hits / count($topicTokens)) * 0.68;
                $score += min(0.42, $synHits * 0.36);
            } elseif ($serie !== null && $attSerie === $serie) {
                $score += 0.62;
            }

            if ($serie !== null && $attSerie === $serie && $score > 0.0) {
                $score += 0.16;
            }
            if ($wantTipo !== null && ($att['tipo'] ?? '') === $wantTipo && $score > 0.0) {
                $score += 0.08;
            }
            if (isset($ftIds[(int)$att['id']])) {
                $score += 0.22;
            }

            $score = min(1.0, round($score, 3));
            if ($score > 0.18) {
                $scored[] = ['score' => $score, 'att' => $att];
            }
        }

        usort($scored, static fn (array $a, array $b): int => $b['score'] <=> $a['score'] ?: ((int)($b['att']['downloads'] ?? 0) <=> (int)($a['att']['downloads'] ?? 0)));

        $topScore = !empty($scored) ? (float)$scored[0]['score'] : 0.0;
        $items    = array_map(static fn (array $s): array => $s['att'], array_slice($scored, 0, $limit));

        return ['items' => $items, 'score' => $topScore];
    }

    /**
     * Recomenda 1 a 3 livros reais para o fluxo guiado (perfil + objetivo).
     *
     * @return array<int, array<string, mixed>>
     */
    public function recommendBooksGuided(string $perfil, string $objetivo, int $limit = 3): array
    {
        $catalog = $this->getCatalog();
        $livros  = $catalog['livros'];
        if (empty($livros)) {
            return [];
        }

        $wantedTags = match ($perfil) {
            '1_ano'      => ['1-serie-em', 'prova-paulista'],
            '2_ano'      => ['2-serie-em', 'prova-paulista'],
            '3_ano'      => ['3-serie-em', 'prova-paulista'],
            'vestibular' => ['prova-paulista', 'fisica', '3-serie-em'],
            'faculdade'  => ['calculo-e-ga', 'software-maxima'],
            'professor'  => ['software-maxima', 'prova-paulista', 'matemagicas'],
            'curioso'    => ['matemagicas', 'economia'],
            default      => ['prova-paulista'],
        };

        $objectiveTags = match ($objetivo) {
            'prova_paulista' => ['prova-paulista'],
            'fisica'         => ['fisica', 'prova-paulista'],
            'matematica'     => ['1-serie-em', '2-serie-em', '3-serie-em', 'prova-paulista'],
            'maxima'         => ['software-maxima'],
            'calculo'        => ['calculo-e-ga'],
            'curiosidades'   => ['matemagicas', 'economia'],
            default          => [],
        };

        $scored = [];
        foreach ($livros as $book) {
            $tagSlugs = array_map(static fn (array $t): string => (string)$t['slug'], $book['tags'] ?? []);
            $score    = 0;

            foreach ($wantedTags as $idx => $wt) {
                if (in_array($wt, $tagSlugs, true)) {
                    $score += (30 - ($idx * 6));
                }
            }
            foreach ($objectiveTags as $ot) {
                if (in_array($ot, $tagSlugs, true)) {
                    $score += 25;
                }
            }
            if (!empty($book['destaque'])) {
                $score += 4;
            }
            if (!empty($book['links_compra'])) {
                $score += 2;
            }

            if ($score > 6) {
                $scored[] = ['score' => $score, 'book' => $book];
            }
        }

        usort($scored, static fn (array $a, array $b): int => $b['score'] <=> $a['score'] ?: ((int)$a['book']['ordem'] <=> (int)$b['book']['ordem']));

        if (empty($scored)) {
            return array_slice($livros, 0, $limit);
        }

        return array_map(static fn (array $s): array => $s['book'], array_slice($scored, 0, $limit));
    }

    /**
     * @param array<int, string> $list
     */
    private function tokenMatchesList(string $token, array $list): bool
    {
        foreach ($list as $item) {
            if (TextNormalizer::fuzzyMatches($token, $item)) {
                return true;
            }
        }
        return false;
    }
}
