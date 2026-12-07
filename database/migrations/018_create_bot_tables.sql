-- Migração 018: Tabelas do Assistente do Prof. Richard (base de conhecimento FAQ, logs anonimizados e configurações)
-- Aditiva e reversível: a versão SEM bot continua funcionando normalmente mesmo com estas tabelas presentes.
-- Rollback:
--   DROP TABLE IF EXISTS bot_logs;
--   DROP TABLE IF EXISTS bot_conhecimento;
--   DELETE FROM settings WHERE chave IN ('bot_ativo', 'bot_nome', 'bot_saudacao', 'bot_limiar');

CREATE TABLE IF NOT EXISTS bot_conhecimento (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pergunta VARCHAR(255) NOT NULL,
    resposta TEXT NOT NULL,
    palavras_chave VARCHAR(500) NOT NULL DEFAULT '',
    sinonimos VARCHAR(500) NOT NULL DEFAULT '',
    link_label VARCHAR(120) DEFAULT NULL,
    link_url VARCHAR(255) DEFAULT NULL,
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    ordem INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_bot_conhecimento_ativo_ordem (ativo, ordem),
    FULLTEXT KEY ft_bot_conhecimento (pergunta, palavras_chave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bot_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    visitante_hash CHAR(64) NOT NULL,
    pergunta_mascarada VARCHAR(200) NOT NULL,
    intencao VARCHAR(40) NOT NULL DEFAULT 'fora_escopo',
    confianca DECIMAL(4,3) NOT NULL DEFAULT 0.000,
    respondida TINYINT(1) NOT NULL DEFAULT 0,
    post_ids VARCHAR(255) DEFAULT NULL,
    KEY idx_bot_logs_created_at (created_at),
    KEY idx_bot_logs_respondida (respondida, created_at),
    KEY idx_bot_logs_visitante_created (visitante_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO settings (chave, valor, updated_at) VALUES
('bot_ativo', '1', NOW()),
('bot_nome', 'Assistente do Prof. Richard', NOW()),
('bot_saudacao', 'Olá! Sou o assistente automático do Portal Prof. Richard. Posso ajudar você a encontrar livros autorais, listas de exercícios em PDF, resumos teóricos e páginas do site.', NOW()),
('bot_limiar', '0.35', NOW());

-- Seed inicial de FAQs estritamente baseado em fatos comprovados pelo sistema (idempotente)
INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'Como baixar ou visualizar as listas de exercícios e materiais em PDF?',
    '<p>Todos os PDFs de listas de exercícios e resumos teóricos estão na página <strong>Ensino Médio</strong>, organizados por série (1º, 2º e 3º ano) e disciplina. Você pode clicar em <strong>Visualizar</strong> para ler no próprio navegador ou em <strong>Baixar</strong> para salvar gratuitamente, sem precisar de cadastro.</p>',
    'baixar pdf visualizar download lista exercicios material teorico gratis gratuito',
    'apostila, arquivo, imprimir, abrir pdf, pegar lista',
    'Abrir materiais do Ensino Médio',
    '/ensino-medio',
    1,
    1
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'Como baixar ou visualizar as listas de exercícios e materiais em PDF?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'Preciso criar conta ou fazer login para acessar os materiais do site?',
    '<p>Não! Todo o acervo de listas de exercícios, resumos teóricos, curiosidades e a vitrine de livros do portal são <strong>100% públicos e gratuitos</strong>, sem necessidade de cadastro ou login.</p>',
    'conta cadastro login senha entrar cadastrar registro aluno gratuito',
    'precisa logar, fazer conta, inscricao, matricula',
    'Explorar materiais gratuitos',
    '/ensino-medio',
    1,
    2
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'Preciso criar conta ou fazer login para acessar os materiais do site?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'Onde encontro e como comprar os livros do Prof. Richard?',
    '<p>Todos os livros autorais estão reunidos na página <strong>Livros</strong>, com capa, descrição e botões diretos para as lojas oficiais cadastradas (como a Amazon). Valores, frete, disponibilidade e formas de pagamento aparecem diretamente na página de cada loja.</p>',
    'onde comprar livros loja amazon adquirir catalogo vitrine obra ebook kindle',
    'venda, livraria, link de compra, comprar livro',
    'Ver vitrine de livros',
    '/livros',
    1,
    3
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'Onde encontro e como comprar os livros do Prof. Richard?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'Como falar com o Professor Richard?',
    '<p>Você pode enviar sua mensagem diretamente pelo formulário da página <strong>Contato</strong>. Basta informar seu nome, e-mail, perfil e assunto para que o professor receba sua mensagem.</p>',
    'contato falar professor richard email mensagem duvida convite',
    'atendimento, suporte, escrever, mandar mensagem, telefone, whatsapp',
    'Ir para a página de Contato',
    '/contato',
    1,
    4
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'Como falar com o Professor Richard?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'Quem é o Prof. Me. Richard?',
    '<p>O Prof. Me. Richard é docente de <strong>Matemática e Física desde 2001</strong>, Mestre em Educação (UNIARA), com licenciaturas em Matemática, Física e Pedagogia. Leciona no Centro Paula Souza (Etec) e na UNIP, e é autor de livros de Matemática, Física, software MAXIMA e Prova Paulista.</p>',
    'quem e professor richard formacao curriculo biografia sobre etec unip autor',
    'historia, experiencia, mestrado, docente',
    'Conhecer a página Sobre',
    '/sobre',
    1,
    5
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'Quem é o Prof. Me. Richard?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'O que são as Matemágicas do portal?',
    '<p>A seção <strong>Matemágicas</strong> reúne curiosidades matemáticas, paradoxos e truques algébricos explicados passo a passo, incluindo um cartão interativo e simulador para aprender matemática de forma divertida.</p>',
    'matemagicas curiosidades truques paradoxos jogos matematica divertida',
    'magica, desafio, charada, truque matematico',
    'Explorar Matemágicas',
    '/curiosidades',
    1,
    6
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'O que são as Matemágicas do portal?'
);

INSERT INTO bot_conhecimento (pergunta, resposta, palavras_chave, sinonimos, link_label, link_url, ativo, ordem)
SELECT
    'O site usa cookies de rastreamento ou coleta meus dados pessoais?',
    '<p>O portal não utiliza cookies de rastreamento nem armazena IP puro. As estatísticas de acesso são anônimas e agregadas, em conformidade com a LGPD. Você pode conferir todos os detalhes na página de Privacidade.</p>',
    'privacidade lgpd cookies dados pessoais rastreamento anonimo seguranca',
    'politica de privacidade, coleta de dados, ip',
    'Ler página de Privacidade',
    '/privacidade',
    1,
    7
WHERE NOT EXISTS (
    SELECT 1 FROM bot_conhecimento WHERE pergunta = 'O site usa cookies de rastreamento ou coleta meus dados pessoais?'
);
