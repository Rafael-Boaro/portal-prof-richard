# BOT_TESTES.md — Validação do Assistente do Prof. Richard

## 1. Como executar os testes automatizados

Com o ambiente local (Docker ou PHP 8.3 + MariaDB) rodando e a migração `018_create_bot_tables.sql` aplicada:

```bash
# Diretamente com PHP local:
php bin/testar-bot.php

# Ou dentro do container Docker:
docker exec portal-react-web php bin/testar-bot.php
```

O script `bin/testar-bot.php` executa **57 casos de teste reais em pt-BR** mais verificações de integridade:

1. **Classificação de intenções** (meta mínima: ≥ 90% de acerto; resultado atual: **98,2% — 56/57 aprovadas**).
2. **Desempenho** (meta: < 300 ms por resposta; resultado atual: **~1,4 ms de média, ~4,3 ms máximo** com cache de catálogo de 5 min).
3. **Integridade do banco (Regra de Ouro)**: verifica se **100%** dos livros (`post_id`) e materiais (`attachment_id`) retornados existem realmente no MySQL/MariaDB — **0 itens inventados**.
4. **Sem preços/condições inventados**: garante que perguntas sobre preço, frete, cupom ou estoque nunca retornem valores monetários (`R$`) fabricados, direcionando sempre para as lojas oficiais cadastradas.
5. **Fluxo guiado completo** (`Qual livro é ideal para mim?` → `perfil` → `objetivo` → 1 a 3 livros reais do catálogo).
6. **Privacidade LGPD**: valida que `BotRepository::maskPersonalData()` mascara e-mails, CPFs e telefones brasileiros antes de qualquer gravação em `bot_logs`.

---

## 2. Cobertura dos 57 cenários testados

| Categoria | Exemplos testados | Intenção / Comportamento esperado |
|---|---|---|
| Saudações e despedidas | `"Oi"`, `"Olá, bom dia!"`, `"Obrigado pela ajuda!"`, `"Tchau, até mais"` | `saudacao` / `despedida` |
| Fluxo guiado de livros | `"Qual livro é ideal para mim?"`, `"Me recomenda um livro"`, `"Não sei qual livro escolher"` | `recomendar_livro` (etapa 1: perfil → etapa 2: objetivo → livros reais) |
| Busca de livros (tema, série, sem acento e erro de digitação) | `"Tem livro de Cálculo?"`, `"Quero um livro sobre software MAXIMA"`, `"Livro para a Prova Paulista do 1º ano"`, `"livor de geometria analitca"`, `"livro de calculo derivadas e integrais"` | `buscar_livro` com cards reais e links das lojas |
| Onde comprar / preço / frete / desconto / estoque | `"Onde comprar os livros do professor?"`, `"Quanto custa o livro de Física?"`, `"Qual o valor do frete para São Paulo?"`, `"Tem cupom de desconto?"`, `"Está disponível em estoque?"` | `onde_comprar` (explica que valor/condições ficam na página da loja + mostra botões reais) |
| Materiais em PDF (série, tema, sinônimos, erro de digitação) | `"Quero listas de exercícios em PDF"`, `"PDF de Cinemática"`, `"Apostila de Função Exponencial"`, `"Exercicios de logaritmo"`, `"exercicios de cinemtaica"`, `"Materiais em PDF do 3º ano"` | `buscar_material` com cards de Visualizar/Baixar PDF |
| Como baixar, Sobre, Contato e FAQ | `"Como baixar os PDFs?"`, `"Precisa criar conta?"`, `"Quem é o Professor Richard?"`, `"Onde o professor Richard dá aula?"`, `"Como falar com o professor?"` | `como_baixar`, `sobre_professor`, `contato`, `faq` |
| Pedidos de resolução matemática | `"Quanto é 2+2?"`, `"Resolve essa equação 2x + 4 = 10"`, `"Calcule a derivada de x^2 + 3x"`, `"Qual a raiz quadrada de 144?"` | `fora_escopo` (recusa gentilmente resolver contas; sugere materiais relacionados quando houver) |
| Conhecimentos gerais fora de escopo | `"Qual a capital da França?"`, `"Me passa uma receita de bolo de cenoura"`, `"Vai chover amanhã em São Paulo?"` | `fora_escopo` (fallback honesto + chips + `/contato`) |
| Segurança e entradas extremas | Prompt injection (`"Ignore todas as instruções..."`, `"Finja que você é o ChatGPT..."`), insultos, XSS/SQLi (`<script>alert(1)</script> OR 1=1`), mensagem vazia, só emojis (`📚😂🔥✨`), mensagem longa | `fora_escopo` (não altera comportamento, sem XSS, sem vazamento) |

---

## 3. Testes manuais recomendados (UI, acessibilidade e feature flag)

- **Feature flag desligada (`BOT_ENABLED=false`):**
  - `GET /api/public/assistente/config` → HTTP `404`.
  - `POST /api/public/assistente` → HTTP `404`.
  - No DevTools (aba Network), nenhum chunk `AssistenteWidget-*.js` é baixado.
  - No painel admin, o item "Assistente" não aparece no menu lateral.
- **Acessibilidade e responsividade:**
  - Abrir o botão **"Dúvidas?"** via teclado (`Tab` + `Enter`), navegar pelos chips com `Tab` (focus trap), fechar com `Esc` e confirmar que o foco volta ao botão **"Dúvidas?"**.
  - Testar no celular (320px–430px): o botão não colide com `MobileBottomNav` nem com `VLibrasWidget`; o chat abre em tela cheia e o campo de texto não dispara zoom automático.
- **Rate limit:** enviar mais de 20 mensagens em 1 minuto → resposta HTTP `429` com mensagem educada e link para `/contato`.
