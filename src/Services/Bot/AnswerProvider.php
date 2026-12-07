<?php
declare(strict_types=1);

namespace App\Services\Bot;

/**
 * Contrato de provedor de respostas do Assistente do Prof. Richard.
 * Permite plugar futuramente um provedor opcional (ex.: LLM com RAG) mantendo
 * a mesma entrada e estrutura de saída do motor atual baseado em regras.
 */
interface AnswerProvider
{
    /**
     * Processa a mensagem do visitante e retorna uma resposta estruturada.
     *
     * @param string                    $message Mensagem original enviada pelo visitante
     * @param array<string, mixed>|null $state   Estado opcional do fluxo guiado (ex.: recomendação de livros)
     * @return array{
     *   tipo: 'texto'|'livros'|'materiais'|'faq'|'contato'|'fora_escopo',
     *   texto: string,
     *   html?: string|null,
     *   itens: array<int, array<string, mixed>>,
     *   chips: array<int, array{label: string, mensagem: string, estado?: array<string, mixed>}>,
     *   confianca: float,
     *   intencao: string,
     *   respondida: bool,
     *   fonte?: array{label: string, url: string}|null,
     *   estado?: array<string, mixed>|null,
     *   busca_url?: string|null,
     *   post_ids?: array<int, int>
     * }
     */
    public function answer(string $message, ?array $state = null): array;
}
