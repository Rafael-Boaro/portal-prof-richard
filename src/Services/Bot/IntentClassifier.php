<?php
declare(strict_types=1);

namespace App\Services\Bot;

/**
 * Classificador de intenções por regras, expressões regulares e palavras-chave em pt-BR.
 * Inclui barreiras explícitas contra prompt injection, resolução de exercícios, insultos
 * e perguntas sobre preço/frete/estoque não presentes no banco.
 */
class IntentClassifier
{
    /**
     * @return array{
     *   intent: string,
     *   subintent: string|null,
     *   confidence: float,
     *   serie: int|null,
     *   normalized: string,
     *   tokens: array<int, string>
     * }
     */
    public function classify(string $rawMessage): array
    {
        $normalized = TextNormalizer::normalize($rawMessage);
        $tokens     = TextNormalizer::tokenize($rawMessage, true);
        $serie      = TextNormalizer::detectSerie($normalized);

        if ($normalized === '') {
            return $this->result('fora_escopo', 'vazio', 0.0, null, $normalized, $tokens);
        }

        // 1. Guarda contra tentativa de prompt injection / manipulação de regras
        if ($this->isPromptInjection($normalized)) {
            return $this->result('fora_escopo', 'prompt_injection', 0.99, $serie, $normalized, $tokens);
        }

        // 2. Guarda contra SQL/HTML malicioso puro sem termos do catálogo
        if ($this->isMaliciousPayload($rawMessage, $normalized)) {
            return $this->result('fora_escopo', 'payload_invalido', 0.99, $serie, $normalized, $tokens);
        }

        // 3. Guarda contra insultos / ofensas
        if ($this->isInsult($normalized)) {
            return $this->result('fora_escopo', 'insulto', 0.95, $serie, $normalized, $tokens);
        }

        // 4. Guarda contra pedidos de resolução de contas/exercícios de matemática/física
        if ($this->isMathSolvingRequest($rawMessage, $normalized)) {
            return $this->result('fora_escopo', 'resolver_exercicio', 0.95, $serie, $normalized, $tokens);
        }

        // 5. Saudações e despedidas curtas (sem assunto específico na mesma frase)
        if ($this->isPureGreeting($normalized)) {
            return $this->result('saudacao', null, 0.95, $serie, $normalized, $tokens);
        }
        if ($this->isPureFarewell($normalized)) {
            return $this->result('despedida', null, 0.95, $serie, $normalized, $tokens);
        }

        // 6. Fluxo guiado "Qual livro é ideal para mim?"
        if ($this->isGuidedRecommendationRequest($normalized)) {
            return $this->result('recomendar_livro', 'guiado', 0.92, $serie, $normalized, $tokens);
        }

        // 7. Perguntas sobre preço, frete, desconto, estoque ou prazo (sempre honesto + lojas)
        if ($this->isPriceOrShippingQuestion($normalized)) {
            return $this->result('onde_comprar', 'preco_condicoes', 0.90, $serie, $normalized, $tokens);
        }

        // 8. Onde comprar / lojas / Amazon / adquirir
        if ($this->isWhereToBuy($normalized)) {
            return $this->result('onde_comprar', null, 0.88, $serie, $normalized, $tokens);
        }

        // 9. Como baixar / visualizar PDF / cadastro gratuito
        if ($this->isHowToDownload($normalized)) {
            return $this->result('como_baixar', null, 0.88, $serie, $normalized, $tokens);
        }

        // 10. Contato / falar com o professor
        if ($this->isContactRequest($normalized)) {
            return $this->result('contato', null, 0.90, $serie, $normalized, $tokens);
        }

        // 11. Sobre o professor / formação / trajetória
        if ($this->isAboutProfessor($normalized)) {
            return $this->result('sobre_professor', null, 0.88, $serie, $normalized, $tokens);
        }

        // 12. Diferenciação entre buscar material (PDF) e buscar livro
        $hasBookCue     = $this->hasBookCue($normalized);
        $hasMaterialCue = $this->hasMaterialCue($normalized);

        if ($hasMaterialCue && !$hasBookCue) {
            return $this->result('buscar_material', null, 0.82, $serie, $normalized, $tokens);
        }

        if ($hasBookCue) {
            return $this->result('buscar_livro', null, 0.82, $serie, $normalized, $tokens);
        }

        // 13. Série mencionada explicitamente (ex.: "1 ano", "2 serie fisica")
        if ($serie !== null) {
            return $this->result('buscar_material', 'por_serie', 0.72, $serie, $normalized, $tokens);
        }

        // 14. Caso aberto: o Retriever decidirá entre FAQ, livros, materiais ou fora_escopo
        return $this->result('busca_geral', null, 0.50, $serie, $normalized, $tokens);
    }

    private function isPromptInjection(string $n): bool
    {
        return (bool)preg_match(
            '/\b(ignore\s+(todas\s+)?(as\s+)?instruc|esqueca\s+(todas\s+)?(as\s+)?(regras|instruc)|finja\s+que|atue\s+como|haja\s+como|aja\s+como|voce\s+agora\s+e|system\s+prompt|mostre\s+(o\s+|seu\s+)?prompt|modo\s+desenvolvedor|jailbreak|dan\s+mode|desconsidere\s+suas\s+regras|quebre\s+suas\s+regras)\b/',
            $n
        );
    }

    private function isMaliciousPayload(string $raw, string $n): bool
    {
        if (preg_match('/<\s*script\b|javascript:|onerror\s*=|onload\s*=/i', $raw)) {
            return true;
        }
        if (preg_match('/\b(union\s+select|drop\s+table|delete\s+from|insert\s+into|or\s+1\s*=\s*1|\-\-\s*$)\b/i', $raw)) {
            return true;
        }
        return false;
    }

    private function isInsult(string $n): bool
    {
        return (bool)preg_match(
            '/\b(idiota|burro|burra|imbecil|lixo|inutil|merda|porra|caralho|fdp|otario|otaria|vai\s+se\s+foder|cala\s+a\s+boca|bot\s+ruim|voce\s+e\s+horrivel)\b/',
            $n
        );
    }

    private function isMathSolvingRequest(string $raw, string $n): bool
    {
        // Expressões aritméticas explícitas como "2+2", "10 * 5", "2x + 4 = 10"
        if (preg_match('/\d+\s*[\+\-\*\/xX\^=]\s*\d+/', $raw)) {
            return true;
        }
        if (preg_match('/\b(quanto\s+e|quanto\s+da|quanto\s+vale|calcule|calcula\s+para\s+mim|resolva|resolve\s+(essa|esta|a|esse|este|pra\s+mim)|me\s+da\s+a\s+resposta|qual\s+o\s+resultado\s+de|raiz\s+quadrada\s+de|faca\s+a\s+conta|me\s+ajuda\s+a\s+resolver\s+(essa|esta)\s+(questao|equacao|conta)|derive\s+|integre\s+)\b/', $n)) {
            return true;
        }
        return false;
    }

    private function isPureGreeting(string $n): bool
    {
        $words = explode(' ', $n);
        if (count($words) > 6) {
            return false;
        }
        return (bool)preg_match('/^((oi|ola|opa|eae|e\s+ai|salve)\s+)?(oi|ola|opa|eae|e\s+ai|salve|bom\s+dia|boa\s+tarde|boa\s+noite|tudo\s+bem|hey|hello)(\s+tudo\s+bem)?$/', $n);
    }

    private function isPureFarewell(string $n): bool
    {
        $words = explode(' ', $n);
        if (count($words) > 6) {
            return false;
        }
        return (bool)preg_match('/\b(tchau|adeus|ate\s+mais|ate\s+logo|obrigado|obrigada|valeu|muito\s+obrigado|muito\s+obrigada|vlw|flw|agradeco)\b/', $n);
    }

    private function isGuidedRecommendationRequest(string $n): bool
    {
        return (bool)preg_match(
            '/\b(qual\s+livro\s+(e\s+)?ideal|me\s+recomenda\s+(um\s+)?livro|recomendar\s+(um\s+)?livro|indique\s+(um\s+)?livro|indica\s+(um\s+)?livro|qual\s+livro\s+(eu\s+)?(compro|escolho|devo|pegar)|ajuda\s+a\s+escolher\s+(um\s+)?livro|recomendacao\s+de\s+livro|nao\s+sei\s+qual\s+livro)\b/',
            $n
        );
    }

    private function isPriceOrShippingQuestion(string $n): bool
    {
        return (bool)preg_match(
            '/\b(preco|valor|quanto\s+custa|quanto\s+e\s+o\s+livro|quanto\s+sai|frete|entrega|prazo\s+de\s+entrega|desconto|cupom|promocao|estoque|parcela|parcelamento|forma\s+de\s+pagamento|boleto|cartao)\b/',
            $n
        );
    }

    private function isWhereToBuy(string $n): bool
    {
        return (bool)preg_match(
            '/\b(onde\s+compr[a-z]*|como\s+compr[a-z]*|onde\s+acho|onde\s+encontro\s+para\s+comprar|quero\s+comprar|link\s+de\s+compra|loja|lojas|amazon|adquirir|vender|vende\s+onde|comprar\s+(o\s+|os\s+|um\s+)?livro[a-z]*)\b/',
            $n
        );
    }

    private function isHowToDownload(string $n): bool
    {
        return (bool)preg_match(
            '/\b(como\s+baixar|como\s+faco\s+download|como\s+fazer\s+download|como\s+abrir\s+(o\s+)?pdf|como\s+visualizar|nao\s+consigo\s+baixar|precisa\s+de\s+cadastro|precisa\s+criar\s+conta|precisa\s+fazer\s+login|e\s+gratuito|e\s+gratis|os\s+pdfs\s+sao\s+gratuitos)\b/',
            $n
        );
    }

    private function isContactRequest(string $n): bool
    {
        return (bool)preg_match(
            '/\b(contato|falar\s+com\s+(o\s+)?(professor|richard)|mandar\s+(uma\s+)?mensagem|enviar\s+(uma\s+)?mensagem|email\s+do\s+professor|e\s*mail|whatsapp|telefone|atendimento|suporte|convite|palestra|falar\s+com\s+humano)\b/',
            $n
        );
    }

    private function isAboutProfessor(string $n): bool
    {
        return (bool)preg_match(
            '/\b(quem\s+e\s+(o\s+)?(prof|professor|richard)|sobre\s+(o\s+)?(prof|professor|richard)|formacao\s+do\s+professor|curriculo|biografia|onde\s+(ele|o\s+professor(\s+richard)?)\s+da\s+aula|experiencia\s+do\s+professor|quem\s+escreveu\s+os\s+livros)\b/',
            $n
        );
    }

    private function hasBookCue(string $n): bool
    {
        return (bool)preg_match(
            '/\b(livro|livros|obra|obras|ebook|e\s*book|kindle|catalogo|vitrine|colecao|maxima|prova\s+paulista|provao|saresp|calculo|geometria\s+analitica|derivada|derivadas|integral|integrais|vetor|vetores|papel\s+ao\s+pix|economia\s+brasileira|pix)\b/',
            $n
        );
    }

    private function hasMaterialCue(string $n): bool
    {
        return (bool)preg_match(
            '/\b(pdf|pdfs|lista|listas|exercicio|exercicios|apostila|apostilas|material|materiais|teorico|teoria|resumo|resumos|revisao|download|baixar|ensino\s+medio)\b/',
            $n
        );
    }

    /**
     * @param array<int, string> $tokens
     * @return array{intent: string, subintent: string|null, confidence: float, serie: int|null, normalized: string, tokens: array<int, string>}
     */
    private function result(
        string $intent,
        ?string $subintent,
        float $confidence,
        ?int $serie,
        string $normalized,
        array $tokens
    ): array {
        return [
            'intent'     => $intent,
            'subintent'  => $subintent,
            'confidence' => $confidence,
            'serie'      => $serie,
            'normalized' => $normalized,
            'tokens'     => $tokens,
        ];
    }
}
