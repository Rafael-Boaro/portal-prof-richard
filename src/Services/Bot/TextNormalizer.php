<?php
declare(strict_types=1);

namespace App\Services\Bot;

/**
 * Normalizador textual para português do Brasil:
 * minúsculas, remoção de acentos/pontuação, stopwords, singularização simples
 * e expansão de sinônimos apenas para casamento de busca (nunca para afirmar fatos).
 */
class TextNormalizer
{
    private const STOPWORDS = [
        'a', 'ao', 'aos', 'as', 'ate', 'com', 'como', 'da', 'das', 'de', 'del', 'dela', 'dele',
        'do', 'dos', 'e', 'eh', 'el', 'ela', 'ele', 'em', 'entre', 'era', 'essa', 'esse', 'esta',
        'este', 'eu', 'foi', 'ha', 'isso', 'isto', 'ja', 'la', 'lhe', 'lo', 'mais', 'mas', 'me',
        'meu', 'meus', 'minha', 'minhas', 'muito', 'na', 'nao', 'nas', 'nem', 'no', 'nos', 'nossa',
        'nosso', 'num', 'numa', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo', 'pelos', 'por',
        'pra', 'pro', 'qual', 'quais', 'que', 'quem', 'se', 'sem', 'ser', 'seu', 'seus', 'so',
        'sob', 'sua', 'suas', 'ta', 'tambem', 'tem', 'tenho', 'ter', 'teu', 'to', 'todo', 'todos',
        'um', 'uma', 'umas', 'uns', 'vai', 'voce', 'voces', 'vcs', 'vc', 'queria', 'quero',
        'preciso', 'gostaria', 'pode', 'poderia', 'favor', 'pfv', 'ola', 'oi', 'bom', 'dia',
        'boa', 'tarde', 'noite', 'aqui', 'site', 'portal', 'ter', 'tem', 'algum', 'alguma',
    ];

    /**
     * Mapa de sinônimos apenas para melhorar o casamento de termos no catálogo e FAQ.
     *
     * @var array<string, array<int, string>>
     */
    private const SYNONYMS = [
        'apostila'   => ['pdf', 'lista', 'material', 'teorico'],
        'apostilas'  => ['pdf', 'lista', 'material', 'teorico'],
        'lista'      => ['exercicio', 'pdf', 'material'],
        'exercicio'  => ['lista', 'pdf', 'material'],
        'resumo'     => ['teorico', 'material', 'pdf'],
        'teoria'     => ['teorico', 'material', 'pdf'],
        'pdf'        => ['material', 'lista', 'teorico'],
        'livro'      => ['obra', 'ebook', 'kindle', 'catalogo'],
        'obra'       => ['livro', 'catalogo'],
        'ebook'      => ['livro', 'kindle'],
        'kindle'     => ['livro', 'amazon'],
        'comprar'    => ['adquirir', 'loja', 'amazon'],
        'adquirir'   => ['comprar', 'loja', 'amazon'],
        'saresp'     => ['prova', 'paulista'],
        'provao'     => ['prova', 'paulista'],
        'etec'       => ['vestibular', 'prova', 'paulista'],
        'enem'       => ['vestibular', 'prova', 'paulista', 'eletrodinamica'],
        'vestibular' => ['prova', 'paulista', 'enem'],
        'derivada'   => ['calculo', 'integral'],
        'integral'   => ['calculo', 'derivada'],
        'vetor'      => ['geometria', 'analitica'],
        'pix'        => ['economia', 'dinheiro', 'papel'],
        'dinheiro'   => ['economia', 'pix', 'papel'],
        'truque'     => ['matemagica', 'curiosidade'],
        'curiosidade'=> ['matemagica', 'truque'],
        'magica'     => ['matemagica', 'curiosidade'],
        'fisica'     => ['cinematica', 'dinamica', 'energia', 'eletrodinamica'],
        'matematica' => ['funcao', 'trigonometria', 'estatistica', 'logaritmo'],
        'logaritmo'  => ['logaritmica', 'exponencial'],
        'pa'         => ['progressao', 'aritmetica'],
        'pg'         => ['progressao', 'geometrica'],
    ];

    /**
     * Normaliza string para minúsculas sem acentos e sem pontuação excessiva.
     */
    public static function normalize(string $text): string
    {
        $text = strip_tags($text);
        $text = mb_strtolower($text, 'UTF-8');

        // Normaliza ordinais comuns antes de remover símbolos
        $text = str_replace(
            ['1º', '1ª', '1°', '2º', '2ª', '2°', '3º', '3ª', '3°'],
            ['1 ano', '1 ano', '1 ano', '2 ano', '2 ano', '2 ano', '3 ano', '3 ano', '3 ano'],
            $text
        );

        // Remove acentos pt-BR
        $map = [
            'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a',
            'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
            'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i',
            'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
            'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u',
            'ç' => 'c', 'ñ' => 'n',
        ];
        $text = strtr($text, $map);

        // Mantém letras, números e espaços (remove emojis, pontuação e operadores SQL/HTML)
        $text = preg_replace('/[^a-z0-9\s]/u', ' ', $text) ?? '';
        $text = preg_replace('/\s+/u', ' ', $text) ?? '';

        return trim($text);
    }

    /**
     * Singularização leve para português (apenas para comparação de tokens).
     */
    public static function singularize(string $word): string
    {
        $len = strlen($word);
        if ($len <= 3) {
            return $word;
        }
        if (str_ends_with($word, 'oes') && $len > 5) {
            return substr($word, 0, -3) . 'ao';
        }
        if (str_ends_with($word, 'aes') && $len > 5) {
            return substr($word, 0, -3) . 'ao';
        }
        if (str_ends_with($word, 'eis') && $len > 5) {
            return substr($word, 0, -3) . 'el';
        }
        if (str_ends_with($word, 'is') && $len > 5 && !str_ends_with($word, 'ais')) {
            return substr($word, 0, -1);
        }
        if (str_ends_with($word, 'res') && $len > 5) {
            return substr($word, 0, -2);
        }
        if (str_ends_with($word, 's') && !str_ends_with($word, 'ss') && !str_ends_with($word, 'us')) {
            return substr($word, 0, -1);
        }
        return $word;
    }

    /**
     * Extrai tokens relevantes (sem stopwords) e versão singularizada.
     *
     * @return array<int, string>
     */
    public static function tokenize(string $text, bool $removeStopwords = true): array
    {
        $norm = self::normalize($text);
        if ($norm === '') {
            return [];
        }

        $parts  = explode(' ', $norm);
        $stop   = $removeStopwords ? array_flip(self::STOPWORDS) : [];
        $tokens = [];

        foreach ($parts as $p) {
            if ($p === '') {
                continue;
            }
            if (strlen($p) === 1 && !ctype_digit($p)) {
                continue;
            }
            if ($removeStopwords && isset($stop[$p])) {
                continue;
            }
            $sing = self::singularize($p);
            if ($removeStopwords && isset($stop[$sing])) {
                continue;
            }
            $tokens[] = $sing;
        }

        return array_values(array_unique($tokens));
    }

    /**
     * Expande tokens com sinônimos de domínio (usado apenas como peso secundário na busca).
     *
     * @param array<int, string> $tokens
     * @return array<int, string>
     */
    public static function expandSynonyms(array $tokens): array
    {
        $expanded = [];
        foreach ($tokens as $t) {
            if (isset(self::SYNONYMS[$t])) {
                foreach (self::SYNONYMS[$t] as $syn) {
                    $expanded[] = $syn;
                }
            }
        }
        return array_values(array_unique(array_diff($expanded, $tokens)));
    }

    /**
     * Constrói consulta MySQL FULLTEXT IN BOOLEAN MODE a partir dos tokens limpos.
     */
    public static function buildBooleanQuery(string $text): string
    {
        $tokens = self::tokenize($text, true);
        $terms  = [];
        foreach ($tokens as $t) {
            if (strlen($t) >= 3) {
                $terms[] = $t . '*';
            }
        }
        return implode(' ', array_slice($terms, 0, 8));
    }

    /**
     * Detecta série do Ensino Médio mencionada (1, 2 ou 3) ou null.
     */
    public static function detectSerie(string $normalized): ?int
    {
        if (preg_match('/\b(1\s*ano|1\s*serie|primeiro\s*ano|primeira\s*serie)\b/', $normalized)) {
            return 1;
        }
        if (preg_match('/\b(2\s*ano|2\s*serie|segundo\s*ano|segunda\s*serie)\b/', $normalized)) {
            return 2;
        }
        if (preg_match('/\b(3\s*ano|3\s*serie|terceiro\s*ano|terceira\s*serie)\b/', $normalized)) {
            return 3;
        }
        return null;
    }

    /**
     * Similaridade aproximada para tolerar erros leves de digitação (ex.: "cinematica" vs "cinemtaica").
     */
    public static function fuzzyMatches(string $a, string $b): bool
    {
        if ($a === $b) {
            return true;
        }
        $lenA = strlen($a);
        $lenB = strlen($b);
        if ($lenA < 4 || $lenB < 4) {
            return false;
        }
        if (str_contains($b, $a) || str_contains($a, $b)) {
            return true;
        }
        if (abs($lenA - $lenB) > 2) {
            return false;
        }
        $maxDist = ($lenA >= 7 && $lenB >= 7) ? 2 : 1;
        return levenshtein($a, $b) <= $maxDist;
    }
}
