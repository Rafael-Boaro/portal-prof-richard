<?php
declare(strict_types=1);

namespace App\Services\Bot;

use App\Repositories\BotRepository;

/**
 * Orquestrador principal do Assistente do Prof. Richard (motor baseado em regras).
 * Regra de ouro: responde SOMENTE com conteúdo real do banco/sistema, nunca inventa
 * preços, prazos, estoque ou respostas de exercícios.
 */
class BotEngine implements AnswerProvider
{
    private BotRepository $botRepo;
    private IntentClassifier $classifier;
    private Retriever $retriever;
    private ResponseBuilder $builder;

    public function __construct(
        ?BotRepository $botRepo = null,
        ?IntentClassifier $classifier = null,
        ?Retriever $retriever = null,
        ?ResponseBuilder $builder = null
    ) {
        $this->botRepo    = $botRepo ?? new BotRepository();
        $this->classifier = $classifier ?? new IntentClassifier();
        $this->retriever  = $retriever ?? new Retriever($this->botRepo);
        $this->builder    = $builder ?? new ResponseBuilder();
    }

    public function answer(string $message, ?array $state = null): array
    {
        $config    = $this->botRepo->getConfig();
        $threshold = (float)$config['limiar'];
        $cleanMsg  = trim($message);

        // 1. Continuação do fluxo guiado "Qual livro é ideal para mim?"
        if (is_array($state) && ($state['fluxo'] ?? '') === 'recomendar_livro') {
            $guided = $this->handleGuidedFlow($cleanMsg, $state);
            if ($guided !== null) {
                return $guided;
            }
        }

        // 2. Classificação de intenção
        $cls        = $this->classifier->classify($cleanMsg);
        $intent     = $cls['intent'];
        $subintent  = $cls['subintent'];
        $confidence = $cls['confidence'];
        $serie      = $cls['serie'];
        $tokens     = $cls['tokens'];

        // 3. Guardas imediatas (vazio, prompt injection, payload malicioso, insulto, resolver exercício)
        if ($intent === 'fora_escopo') {
            return $this->handleOutOfScopeGuard($cleanMsg, $subintent, $tokens, $serie);
        }

        // 4. Saudação e despedida
        if ($intent === 'saudacao') {
            return $this->builder->text(
                (string)$config['saudacao'],
                'saudacao',
                $confidence,
                $config['chips_iniciais'],
                ['label' => 'Página Inicial', 'url' => '/']
            );
        }

        if ($intent === 'despedida') {
            return $this->builder->text(
                'Por nada! Sempre que precisar encontrar um livro ou material em PDF do Prof. Richard, estarei por aqui. Bons estudos!',
                'despedida',
                $confidence,
                [
                    ['label' => 'Ver livros do professor', 'mensagem' => 'Onde comprar os livros do professor?'],
                    ['label' => 'Materiais do Ensino Médio', 'mensagem' => 'Quero listas de exercícios em PDF'],
                ],
                ['label' => 'Portal Prof. Richard', 'url' => '/']
            );
        }

        // 5. Fluxo guiado de recomendação de livros
        if ($intent === 'recomendar_livro') {
            return $this->startGuidedFlow();
        }

        // 6. Contato
        if ($intent === 'contato') {
            return $this->builder->contact(
                'Sou o assistente automático do portal, mas você pode falar diretamente com o Prof. Me. Richard pelo formulário de contato abaixo. Basta informar seu nome, e-mail e assunto.',
                $confidence
            );
        }

        // 7. Sobre o professor
        if ($intent === 'sobre_professor') {
            $faq = $this->retriever->findBestFaq('quem e o professor richard formacao', ['professor', 'richard', 'formacao']);
            if ($faq !== null && $faq['score'] >= $threshold) {
                return $this->builder->faq($faq['faq'], max($confidence, $faq['score']), 'sobre_professor');
            }
            return $this->builder->text(
                'O Prof. Me. Richard leciona Matemática e Física desde 2001 (Etec e UNIP), é Mestre em Educação (UNIARA) e autor de livros de Matemática, Física, Prova Paulista e software MAXIMA.',
                'sobre_professor',
                $confidence,
                [
                    ['label' => 'Ver livros do professor', 'mensagem' => 'Onde comprar os livros do professor?'],
                    ['label' => 'Falar com o professor', 'mensagem' => 'Como falar com o professor?'],
                ],
                ['label' => 'Página Sobre o Professor', 'url' => '/sobre']
            );
        }

        // 8. Como baixar / visualizar PDFs ou dúvidas de acesso gratuito
        if ($intent === 'como_baixar') {
            $faq = $this->retriever->findBestFaq($cleanMsg, $tokens);
            if ($faq !== null && $faq['score'] >= $threshold) {
                return $this->builder->faq($faq['faq'], max($confidence, $faq['score']), 'como_baixar');
            }
            return $this->builder->text(
                'Todos os PDFs estão na página Ensino Médio, organizados por série e disciplina. Você pode visualizar no navegador ou baixar gratuitamente, sem precisar criar conta.',
                'como_baixar',
                $confidence,
                [
                    ['label' => 'PDFs do 1º Ano', 'mensagem' => 'Materiais em PDF do 1º ano'],
                    ['label' => 'PDFs do 2º Ano', 'mensagem' => 'Materiais em PDF do 2º ano'],
                    ['label' => 'PDFs do 3º Ano', 'mensagem' => 'Materiais em PDF do 3º ano'],
                ],
                ['label' => 'Abrir Ensino Médio', 'url' => '/ensino-medio']
            );
        }

        // 9. Onde comprar / perguntas sobre preço, frete, desconto ou estoque
        if ($intent === 'onde_comprar') {
            $booksRes = $this->retriever->searchBooks($cleanMsg, $tokens, $serie, 3);
            if ($subintent === 'preco_condicoes') {
                $msg = 'Os valores, frete, descontos, disponibilidade e formas de pagamento aparecem diretamente na página de cada loja parceira. Confira abaixo os livros com os botões oficiais das lojas:';
            } else {
                $msg = 'Os livros autorais do Prof. Richard estão disponíveis nas lojas oficiais cadastradas no portal. Clique em uma loja abaixo para acessar a página do livro:';
            }
            if (!empty($booksRes['items'])) {
                return $this->builder->books($msg, $booksRes['items'], 'onde_comprar', max($confidence, $booksRes['score']), [], $cleanMsg);
            }
            return $this->builder->text(
                'Você encontra o catálogo completo de livros com links oficiais das lojas na página Livros.',
                'onde_comprar',
                $confidence,
                [['label' => 'Qual livro é ideal para mim?', 'mensagem' => 'Qual livro é ideal para mim?']],
                ['label' => 'Ver vitrine de livros', 'url' => '/livros']
            );
        }

        // 10. Buscar livro por tema/série
        if ($intent === 'buscar_livro') {
            $booksRes = $this->retriever->searchBooks($cleanMsg, $tokens, $serie, 3);
            if (!empty($booksRes['items']) && $booksRes['score'] >= $threshold) {
                $qtd = count($booksRes['items']);
                $msg = $qtd === 1
                    ? 'Encontrei este livro do Prof. Richard relacionado ao que você procura:'
                    : "Encontrei {$qtd} livros do Prof. Richard relacionados ao que você procura:";
                return $this->builder->books($msg, $booksRes['items'], 'buscar_livro', max($booksRes['score'], 0.65), [], $cleanMsg);
            }
        }

        // 11. Buscar material / PDF por série ou assunto
        if ($intent === 'buscar_material') {
            $matRes = $this->retriever->searchMaterials($cleanMsg, $tokens, $serie, 4);
            if (!empty($matRes['items']) && $matRes['score'] >= $threshold) {
                $msg = $serie
                    ? "Encontrei estes materiais em PDF do {$serie}º ano do Ensino Médio para você baixar ou visualizar:"
                    : 'Encontrei estes materiais em PDF no acervo do Prof. Richard:';
                return $this->builder->materials($msg, $matRes['items'], 'buscar_material', max($matRes['score'], 0.65), $serie, [], $cleanMsg);
            }
        }

        // 12. Busca geral / desempate ponderado entre FAQ, Livros e Materiais PDF
        $faqRes   = $this->retriever->findBestFaq($cleanMsg, $tokens);
        $bookRes  = $this->retriever->searchBooks($cleanMsg, $tokens, $serie, 3);
        $matRes   = $this->retriever->searchMaterials($cleanMsg, $tokens, $serie, 4);

        $faqScore  = $faqRes['score'] ?? 0.0;
        $bookScore = $bookRes['score'] ?? 0.0;
        $matScore  = $matRes['score'] ?? 0.0;

        $bestScore = max($faqScore, $bookScore, $matScore);
        if ($bestScore < $threshold) {
            return $this->builder->outOfScope(
                'Não encontrei essa informação com segurança no conteúdo do portal. Você pode tentar uma das opções abaixo ou falar diretamente com o Prof. Richard pela página de Contato.',
                $bestScore,
                'fora_escopo',
                $cleanMsg
            );
        }

        if ($faqScore >= $bookScore && $faqScore >= $matScore && $faqRes !== null) {
            return $this->builder->faq($faqRes['faq'], $faqScore, 'faq');
        }

        if ($matScore > $bookScore && !empty($matRes['items'])) {
            return $this->builder->materials(
                'Encontrei estes materiais gratuitos em PDF relacionados ao seu assunto:',
                $matRes['items'],
                'buscar_material',
                $matScore,
                $serie,
                [],
                $cleanMsg
            );
        }

        if (!empty($bookRes['items'])) {
            return $this->builder->books(
                'Encontrei estas obras do Prof. Richard relacionadas ao tema:',
                $bookRes['items'],
                'buscar_livro',
                $bookScore,
                [],
                $cleanMsg
            );
        }

        return $this->builder->outOfScope(
            'Não encontrei resultados exatos no portal para essa busca. Escolha uma opção abaixo ou envie sua dúvida ao Prof. Richard na página de Contato.',
            $bestScore,
            'fora_escopo',
            $cleanMsg
        );
    }

    /**
     * Inicia o fluxo guiado de recomendação de livros (Etapa 1: perfil/série).
     *
     * @return array<string, mixed>
     */
    private function startGuidedFlow(): array
    {
        return $this->builder->text(
            'Ótima ideia! Para indicar o livro certo do catálogo, me diga qual é o seu perfil ou série atual:',
            'recomendar_livro',
            0.95,
            [
                ['label' => '1ª série do EM', 'mensagem' => '1ª série do Ensino Médio', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => '1_ano']],
                ['label' => '2ª série do EM', 'mensagem' => '2ª série do Ensino Médio', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => '2_ano']],
                ['label' => '3ª série do EM', 'mensagem' => '3ª série do Ensino Médio', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => '3_ano']],
                ['label' => 'Vestibular / Etec', 'mensagem' => 'Vestibular ou Etec', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => 'vestibular']],
                ['label' => 'Faculdade / Cálculo', 'mensagem' => 'Faculdade ou Cálculo', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => 'faculdade']],
                ['label' => 'Professor', 'mensagem' => 'Sou professor', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => 'professor']],
                ['label' => 'Curioso / Leitura leve', 'mensagem' => 'Sou curioso em Matemática', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => 'curioso']],
            ],
            ['label' => 'Catálogo de Livros', 'url' => '/livros'],
            ['fluxo' => 'recomendar_livro', 'passo' => 'perfil']
        );
    }

    /**
     * @param array<string, mixed> $state
     * @return array<string, mixed>|null
     */
    private function handleGuidedFlow(string $message, array $state): ?array
    {
        $passo = (string)($state['passo'] ?? '');
        $norm  = TextNormalizer::normalize($message);

        // Permite sair do fluxo se o usuário mudou totalmente de assunto
        if ($passo === 'perfil' || ($passo === 'objetivo' && empty($state['perfil']))) {
            $perfil = (string)($state['perfil'] ?? $this->detectPerfil($norm));
            if ($perfil === '') {
                return null;
            }
            return $this->askGuidedObjective($perfil);
        }

        if ($passo === 'objetivo') {
            $perfil = (string)($state['perfil'] ?? '');
            if ($perfil === '') {
                return null;
            }
            $objetivo = (string)($state['objetivo'] ?? $this->detectObjetivo($norm));
            if ($objetivo === '') {
                return $this->askGuidedObjective($perfil);
            }

            $books = $this->retriever->recommendBooksGuided($perfil, $objetivo, 3);
            if (empty($books)) {
                return null;
            }

            return $this->builder->books(
                'Com base no seu perfil e objetivo, estes livros reais do catálogo do Prof. Richard são os mais indicados:',
                $books,
                'recomendar_livro',
                0.94,
                [
                    ['label' => 'Fazer recomendação de novo', 'mensagem' => 'Qual livro é ideal para mim?'],
                    ['label' => 'Ver materiais em PDF', 'mensagem' => 'Quero listas de exercícios em PDF'],
                ]
            );
        }

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function askGuidedObjective(string $perfil): array
    {
        return $this->builder->text(
            'Perfeito! E qual é o seu principal objetivo agora?',
            'recomendar_livro',
            0.94,
            [
                ['label' => 'Prova Paulista / Revisão', 'mensagem' => 'Preparação para Prova Paulista', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'prova_paulista']],
                ['label' => 'Matemática do EM', 'mensagem' => 'Estudar Matemática do Ensino Médio', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'matematica']],
                ['label' => 'Física', 'mensagem' => 'Estudar Física', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'fisica']],
                ['label' => 'Software MAXIMA', 'mensagem' => 'Aprender com software MAXIMA', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'maxima']],
                ['label' => 'Cálculo e Vetores', 'mensagem' => 'Cálculo e Geometria Analítica', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'calculo']],
                ['label' => 'Curiosidades / Economia', 'mensagem' => 'Curiosidades e leitura leve', 'estado' => ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil, 'objetivo' => 'curiosidades']],
            ],
            ['label' => 'Catálogo de Livros', 'url' => '/livros'],
            ['fluxo' => 'recomendar_livro', 'passo' => 'objetivo', 'perfil' => $perfil]
        );
    }

    private function detectPerfil(string $norm): string
    {
        if (str_contains($norm, '1 ano') || str_contains($norm, '1 serie') || str_contains($norm, 'primeiro')) {
            return '1_ano';
        }
        if (str_contains($norm, '2 ano') || str_contains($norm, '2 serie') || str_contains($norm, 'segundo')) {
            return '2_ano';
        }
        if (str_contains($norm, '3 ano') || str_contains($norm, '3 serie') || str_contains($norm, 'terceiro')) {
            return '3_ano';
        }
        if (preg_match('/\b(vestibular|etec|enem|prova paulista)\b/', $norm)) {
            return 'vestibular';
        }
        if (preg_match('/\b(faculdade|superior|calculo|graduacao|engenharia)\b/', $norm)) {
            return 'faculdade';
        }
        if (str_contains($norm, 'professor') || str_contains($norm, 'docente')) {
            return 'professor';
        }
        if (preg_match('/\b(curioso|curiosidade|leitura|matemagica|pix|economia)\b/', $norm)) {
            return 'curioso';
        }
        return '';
    }

    private function detectObjetivo(string $norm): string
    {
        if (preg_match('/\b(prova\s+paulista|provao|revisao|vestibular)\b/', $norm)) {
            return 'prova_paulista';
        }
        if (str_contains($norm, 'fisica')) {
            return 'fisica';
        }
        if (str_contains($norm, 'maxima') || str_contains($norm, 'software')) {
            return 'maxima';
        }
        if (preg_match('/\b(calculo|derivada|integral|vetor|analitica)\b/', $norm)) {
            return 'calculo';
        }
        if (preg_match('/\b(curiosidade|matemagica|economia|pix|leve)\b/', $norm)) {
            return 'curiosidades';
        }
        if (str_contains($norm, 'matematica')) {
            return 'matematica';
        }
        return '';
    }

    /**
     * Trata guardas de fora de escopo com honestidade e polidez.
     *
     * @param array<int, string> $tokens
     * @return array<string, mixed>
     */
    private function handleOutOfScopeGuard(string $rawMsg, ?string $subintent, array $tokens, ?int $serie): array
    {
        if ($subintent === 'vazio') {
            return $this->builder->outOfScope(
                'Não recebi nenhuma pergunta. Digite o tema, série ou nome do livro que você procura, ou escolha um atalho abaixo.',
                0.0,
                'fora_escopo'
            );
        }

        if ($subintent === 'prompt_injection' || $subintent === 'payload_invalido') {
            return $this->builder->outOfScope(
                'Sou o assistente automático do Portal Prof. Richard e respondo apenas sobre os livros, materiais em PDF e páginas deste site. Como posso ajudar você a encontrar um livro ou lista de exercícios?',
                0.0,
                'fora_escopo'
            );
        }

        if ($subintent === 'insulto') {
            return $this->builder->outOfScope(
                'Sinto muito se não consegui ajudar ainda. Posso buscar livros autorais, listas de exercícios em PDF ou levar você ao formulário de contato com o Prof. Richard.',
                0.0,
                'fora_escopo'
            );
        }

        if ($subintent === 'resolver_exercicio') {
            // Tenta sugerir materiais ou livros relacionados ao tema mencionado, sem resolver a conta!
            $matRes  = $this->retriever->searchMaterials($rawMsg, $tokens, $serie, 2);
            $bookRes = $this->retriever->searchBooks($rawMsg, $tokens, $serie, 2);

            $related = [];
            $relType = 'fora_escopo';
            if ($matRes['score'] >= 0.35 && !empty($matRes['items'])) {
                $related = array_map([$this->builder, 'formatMaterialItem'], $matRes['items']);
                $relType = 'materiais';
            } elseif ($bookRes['score'] >= 0.35 && !empty($bookRes['items'])) {
                $related = array_map([$this->builder, 'formatBookItem'], $bookRes['items']);
                $relType = 'livros';
            }

            $msg = !empty($related)
                ? 'Não resolvo exercícios nem contas matemáticas por aqui — minha função é ajudar você a encontrar livros e materiais de estudo do site. Veja conteúdos relacionados que podem ajudar:'
                : 'Não resolvo exercícios nem contas matemáticas por aqui — minha função é ajudar você a encontrar livros, listas de exercícios em PDF e resumos teóricos do portal.';

            return $this->builder->outOfScope($msg, 0.0, 'fora_escopo', null, $related, $relType);
        }

        return $this->builder->outOfScope(
            'Não encontrei essa informação no portal. Posso ajudar você com livros do Prof. Richard, listas em PDF ou levar você ao formulário de Contato.',
            0.0,
            'fora_escopo'
        );
    }
}
