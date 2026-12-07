-- Portal Prof. Richard — Schema completo + Seed com dados reais do legado
-- Uso: mysql -u USER -p BANCO < database/seed_completo.sql

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Migração 001: Tabela de administradores
-- Rollback: DROP TABLE IF EXISTS admins;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `senha` VARCHAR(255) NOT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 002: Tokens de "manter conectado" (padrão selector+validator)
-- Rollback: DROP TABLE IF EXISTS admin_remember_tokens;

CREATE TABLE IF NOT EXISTS `admin_remember_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id` INT UNSIGNED NOT NULL,
  `selector` CHAR(32) NOT NULL,       -- 32 hex chars (16 bytes aleatórios), índice público
  `validator_hash` CHAR(64) NOT NULL, -- SHA-256 do validator (nunca armazene o validator bruto)
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_selector` (`selector`),
  KEY `idx_admin_id` (`admin_id`),
  CONSTRAINT `fk_remember_admin` FOREIGN KEY (`admin_id`)
    REFERENCES `admins` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 003: Rate limiting de tentativas de login
-- Rollback: DROP TABLE IF EXISTS login_attempts;

CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip` VARCHAR(45) NOT NULL,          -- suporta IPv6
  `email` VARCHAR(150) DEFAULT NULL,
  `success` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ip_created` (`ip`, `created_at`),
  KEY `idx_email_created` (`email`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 004: Log de ações sensíveis do admin
-- Rollback: DROP TABLE IF EXISTS audit_log;

CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id` INT UNSIGNED DEFAULT NULL,  -- NULL se admin deletado
  `action` VARCHAR(100) NOT NULL,        -- ex: 'login_success', 'post_created', 'admin_password_changed'
  `target_type` VARCHAR(50) DEFAULT NULL, -- ex: 'post', 'attachment', 'admin'
  `target_id` INT UNSIGNED DEFAULT NULL,
  `details` JSON DEFAULT NULL,           -- dados extras em JSON
  `ip` VARCHAR(45) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_action` (`admin_id`, `action`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 005: Categorias (substitui tabela materias + tipos de conteúdo)
-- Rollback: DROP TABLE IF EXISTS categories;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `tipo` ENUM('disciplina','colecao') NOT NULL DEFAULT 'disciplina',
  -- tipo 'disciplina': Matemática/Física/Estudos Avançados por série
  -- tipo 'colecao': Livros, Curiosidades, Cursos
  `serie` TINYINT UNSIGNED DEFAULT NULL,  -- 1, 2, 3 ou NULL para coleções
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`),
  KEY `idx_tipo_serie` (`tipo`, `serie`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dados iniciais: disciplinas (vindas da tabela materias legada)
-- ATENÇÃO: a tabela legada usa 'Matematica', 'Fisica', 'Estudos Avançados' (sem acento em Mat/Fis).
-- A coluna nome_materia_legado serve de referência para o JOIN na migração 010.
INSERT IGNORE INTO `categories` (`nome`, `slug`, `tipo`, `serie`, `ordem`) VALUES
('Matemática', 'matematica-1ano', 'disciplina', 1, 1),
('Física',     'fisica-1ano',     'disciplina', 1, 2),
('Estudos Avançados', 'estudos-avancados-1ano', 'disciplina', 1, 3),
('Matemática', 'matematica-2ano', 'disciplina', 2, 1),
('Física',     'fisica-2ano',     'disciplina', 2, 2),
('Estudos Avançados', 'estudos-avancados-2ano', 'disciplina', 2, 3),
('Matemática', 'matematica-3ano', 'disciplina', 3, 1),
('Física',     'fisica-3ano',     'disciplina', 3, 2),
('Estudos Avançados', 'estudos-avancados-3ano', 'disciplina', 3, 3),
('Livros',          'livros',           'colecao', NULL, 10),
('Curiosidades',    'curiosidades',     'colecao', NULL, 11),
('Cursos Gratuitos','cursos-gratuitos', 'colecao', NULL, 12);

-- Migração 006: Tags (opcional, para busca refinada)
-- Rollback: DROP TABLE IF EXISTS tags;

CREATE TABLE IF NOT EXISTS `tags` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(60) NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 007: Posts (substitui livro_insert, cursos, matemagicas)
-- Rollback: DROP TABLE IF EXISTS post_tag; DROP TABLE IF EXISTS posts;

CREATE TABLE IF NOT EXISTS `posts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `admin_id` INT UNSIGNED DEFAULT NULL,  -- quem criou
  `titulo` VARCHAR(255) NOT NULL,
  `subtitulo` VARCHAR(255) DEFAULT NULL,
  `slug` VARCHAR(280) NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `conteudo` LONGTEXT DEFAULT NULL,      -- rich text / markdown
  `link_externo` VARCHAR(600) DEFAULT NULL, -- Amazon, YouTube etc
  `video_url` VARCHAR(600) DEFAULT NULL, -- vídeo de apresentação da obra
  `links_compra` TEXT DEFAULT NULL,      -- JSON com N links de lojas HTTPS
  `formato` VARCHAR(120) DEFAULT NULL,   -- ex.: E-book Kindle, Impresso e E-book
  `imagem` VARCHAR(300) DEFAULT NULL,    -- caminho relativo à imagem de capa
  `destaque` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('publicado','rascunho','agendado') NOT NULL DEFAULT 'publicado',
  `publicar_em` DATETIME DEFAULT NULL,   -- para agendamento
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`),
  KEY `idx_category_status` (`category_id`, `status`),
  KEY `idx_destaque` (`destaque`),
  KEY `idx_publicar_em` (`publicar_em`),
  FULLTEXT KEY `ft_busca` (`titulo`, `descricao`, `conteudo`),
  CONSTRAINT `fk_post_category` FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_post_admin` FOREIGN KEY (`admin_id`)
    REFERENCES `admins` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_tag` (
  `post_id` INT UNSIGNED NOT NULL,
  `tag_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`post_id`, `tag_id`),
  CONSTRAINT `fk_pt_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_tag`  FOREIGN KEY (`tag_id`)  REFERENCES `tags` (`id`)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 008: Anexos/PDFs (substitui pdf_insert e pdf_teorico)
-- Rollback: DROP TABLE IF EXISTS attachments;

CREATE TABLE IF NOT EXISTS `attachments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,  -- qual disciplina/série
  `admin_id` INT UNSIGNED DEFAULT NULL,
  `nome` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(280) NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `tipo` ENUM('lista','teorico','outro') NOT NULL DEFAULT 'lista',
  `filename` VARCHAR(300) NOT NULL,     -- nome do arquivo em storage/pdfs/
  `mime_type` VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
  `tamanho` INT UNSIGNED DEFAULT NULL,  -- bytes
  `downloads` INT UNSIGNED NOT NULL DEFAULT 0,
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`),
  KEY `idx_category_tipo` (`category_id`, `tipo`),
  FULLTEXT KEY `ft_busca` (`nome`, `descricao`),
  CONSTRAINT `fk_attach_category` FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_attach_admin` FOREIGN KEY (`admin_id`)
    REFERENCES `admins` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 009: Configurações do sistema
-- Rollback: DROP TABLE IF EXISTS settings;

CREATE TABLE IF NOT EXISTS `settings` (
  `chave` VARCHAR(100) NOT NULL,
  `valor` TEXT DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`chave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `settings` (`chave`, `valor`) VALUES
('site_nome',        'Portal Prof. Richard'),
('site_descricao',   'Material de apoio para o Ensino Médio — Matemática, Física e mais'),
('contato_email',    'didaticamaxima@gmail.com'),
('contato_whatsapp', ''),
('google_analytics', ''),
('manutencao',       '0');

-- Migração 011: Mensagens recebidas pelo formulário de contato público
-- Rollback: DROP TABLE IF EXISTS contact_messages;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `tipo` ENUM('aluno','professor','responsavel','visitante') NOT NULL DEFAULT 'aluno',
  `assunto` VARCHAR(200) NOT NULL DEFAULT 'Contato pelo Portal',
  `mensagem` TEXT NOT NULL,
  `ip` VARCHAR(45) NOT NULL,
  `lida` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lida_created` (`lida`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migração 014: Rastreamento anônimo (LGPD) de cliques em botões de compra de livros
-- Rollback: DROP TABLE IF EXISTS cliques_compra;

CREATE TABLE IF NOT EXISTS `cliques_compra` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` INT UNSIGNED NOT NULL,
  `loja` VARCHAR(80) NOT NULL,
  `origem` VARCHAR(60) DEFAULT NULL,
  `ip_hash` CHAR(64) NOT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_post_created` (`post_id`, `created_at`),
  KEY `idx_loja_created` (`loja`, `created_at`),
  KEY `idx_ip_rate` (`ip_hash`, `created_at`),
  CONSTRAINT `fk_cliques_compra_post` FOREIGN KEY (`post_id`)
    REFERENCES `posts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin inicial: crie via CLI após importar o banco (php bin/criar-admin.php)

-- Anexos: Listas de Exercícios (23 PDFs)
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Função Exponencial', 'lista-87', 'Função Exponencial', 'lista', 'arquivos_lista/PDF-Função Exponencial.pdf', 'application/pdf', 470475, 87, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-1 Cinemática - lista de exercícios', 'lista-89', '1 Cinemática - lista de exercícios', 'lista', 'arquivos_lista/PDF-1 Cinemática - lista de exercícios.pdf', 'application/pdf', 434148, 89, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-2 Dinâmica - Lista de Exercícios', 'lista-90', '2 Dinâmica - Lista de Exercícios', 'lista', 'arquivos_lista/PDF-2 Dinâmica - Lista de Exercícios.pdf', 'application/pdf', 584873, 90, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-3 Energia - Lista de Exercícios', 'lista-91', '3 Energia - Lista de Exercícios', 'lista', 'arquivos_lista/PDF-3 Energia - Lista de Exercícios.pdf', 'application/pdf', 421290, 91, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Função Logaritmica - lista de exercícios', 'lista-92', 'Função Logaritmica - lista de exercícios', 'lista', 'arquivos_lista/PDF-Função Logaritmica - lista de exercícios.pdf', 'application/pdf', 591778, 92, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Lista 1 Eletrodinâmica (ENEM)', 'lista-93', 'Lista 1 Eletrodinâmica (ENEM)', 'lista', 'arquivos_lista/PDF-Lista 1 Eletrodinâmica (ENEM).pdf', 'application/pdf', 309642, 93, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Lista 2 Eletrodinâmica', 'lista-94', 'Lista 2 Eletrodinâmica', 'lista', 'arquivos_lista/PDF-Lista 2 Eletrodinâmica.pdf', 'application/pdf', 434552, 94, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Lista 3 Eletrodinâmica', 'lista-95', 'Lista 3 Eletrodinâmica', 'lista', 'arquivos_lista/PDF-Lista 3 Eletrodinâmica.pdf', 'application/pdf', 173904, 95, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Resistores - lista de exercícios', 'lista-96', 'Resistores - lista de exercícios', 'lista', 'arquivos_lista/PDF-Resistores - lista de exercícios.pdf', 'application/pdf', 456035, 96, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-PA - Lista de Exercícios', 'lista-97', 'Progressão Aritmética (PA) - Lista de Exercícios', 'lista', 'arquivos_lista/PDF-PA - Lista de Exercícios.pdf', 'application/pdf', 219008, 97, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-PG - lista de exercícios', 'lista-98', 'Progressão Geométrica (PG) - lista de exercícios', 'lista', 'arquivos_lista/PDF-PG - lista de exercícios.pdf', 'application/pdf', 303214, 98, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Trigonometria no triângulo: lista de exercícios', 'lista-99', 'Trigonometria no triângulo: lista de exercícios', 'lista', 'arquivos_lista/PDF-Trigonometria no triângulo: lista de exercícios.pdf', 'application/pdf', 392028, 99, NOW() FROM `categories` WHERE `slug` = 'matematica-2ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Estatística: lista 1 de exercícios', 'lista-100', 'Estatística: lista 1 de exercícios', 'lista', 'arquivos_lista/PDF-Estatística: lista 1 de exercícios.pdf', 'application/pdf', 517184, 100, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Geometria Espacial: lista de exercícios', 'lista-102', 'Geometria Espacial: lista de exercícios', 'lista', 'arquivos_lista/PDF-Geometria Espacial: lista de exercícios.pdf', 'application/pdf', 585986, 102, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão para a prova de Função Exponencial', 'lista-105', 'Revisão para a prova de Função Exponencial', 'lista', 'arquivos_lista/PDF-Revisão para a prova de Função Exponencial.pdf', 'application/pdf', 304267, 105, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Estatística - lista 2 de exercícios', 'lista-106', 'Estatística - lista 2 de exercícios', 'lista', 'arquivos_lista/PDF-Estatística - lista 2 de exercícios.pdf', 'application/pdf', 403578, 106, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão de trigonometria para a Prova', 'lista-107', 'Revisão de trigonometria para a Prova', 'lista', 'arquivos_lista/PDF-Revisão de trigonometria para a Prova.pdf', 'application/pdf', 278871, 107, NOW() FROM `categories` WHERE `slug` = 'matematica-2ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão de 2 de trigonometria', 'lista-108', 'Revisão de trigonometria para a Prova', 'lista', 'arquivos_lista/PDF-Revisão de 2 de trigonometria.pdf', 'application/pdf', 341546, 108, NOW() FROM `categories` WHERE `slug` = 'matematica-2ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão para a prova de Estatística', 'lista-109', 'Revisão para a prova de Estatística', 'lista', 'arquivos_lista/PDF-Revisão para a prova de Estatística.pdf', 'application/pdf', 179756, 109, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Lista de Aprofundamento de Geometria Espacial', 'lista-110', 'Lista de Aprofundamento de Geometria Espacial', 'lista', 'arquivos_lista/PDF-Lista de Aprofundamento de Geometria Espacial.pdf', 'application/pdf', 345590, 110, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão para a prova de dinâmica', 'lista-111', 'Revisão para a prova de dinâmica', 'lista', 'arquivos_lista/PDF-Revisão para a prova de dinâmica.pdf', 'application/pdf', 140083, 111, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Geometria Espacial - Revisão para a Prova', 'lista-112', 'Geometria Espacial - Revisão para a Prova', 'lista', 'arquivos_lista/PDF-Geometria Espacial - Revisão para a Prova.pdf', 'application/pdf', 285385, 112, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Geom Espacial - Revisão Final para a Prova', 'lista-113', 'Geom Espacial - Revisão Final para a Prova', 'lista', 'arquivos_lista/PDF-Geom Espacial - Revisão Final para a Prova.pdf', 'application/pdf', 140767, 113, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;

-- Anexos: Material Teórico (17 PDFs)
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Função Exponencial', 'teorico-83', 'Função Exponencial', 'teorico', 'arquivos_material_teorico/PDF-Função Exponencial.pdf', 'application/pdf', 327048, 83, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão 1 Formas de Energia', 'teorico-84', 'Revisão 1 Formas de Energia', 'teorico', 'arquivos_material_teorico/PDF-Revisão 1 Formas de Energia.pdf', 'application/pdf', 3544723, 84, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão 2 Usina Hidrelétrica', 'teorico-85', 'Revisão 2 Usina Hidrelétrica', 'teorico', 'arquivos_material_teorico/PDF-Revisão 2 Usina Hidrelétrica.pdf', 'application/pdf', 5788543, 85, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão 3 O Caminho da eletricidade', 'teorico-86', 'Revisão 3 O Caminho da eletricidade', 'teorico', 'arquivos_material_teorico/PDF-Revisão 3 O Caminho da eletricidade.pdf', 'application/pdf', 2000057, 86, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-1 Cinemática - Material Teórico', 'teorico-87', '1 Cinemática - Material Teórico', 'teorico', 'arquivos_material_teorico/PDF-1 Cinemática - Material Teórico.pdf', 'application/pdf', 486532, 87, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-2 Dinâmica - material teórico', 'teorico-88', '2 Dinâmica - material teórico', 'teorico', 'arquivos_material_teorico/PDF-2 Dinâmica - material teórico.pdf', 'application/pdf', 693033, 88, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-3 Energia - Material teórico', 'teorico-89', '3 Energia - Material teórico', 'teorico', 'arquivos_material_teorico/PDF-3 Energia - Material teórico.pdf', 'application/pdf', 421290, 89, NOW() FROM `categories` WHERE `slug` = 'fisica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Função Exponencial – Revisão volta às aulas', 'teorico-90', 'Função Exponencial – Revisão volta às aulas', 'teorico', 'arquivos_material_teorico/PDF-Função Exponencial – Revisão volta às aulas.pdf', 'application/pdf', 71059, 90, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Função Logaritmica - material teórico', 'teorico-91', 'Função Logaritmica - material teórico', 'teorico', 'arquivos_material_teorico/PDF-Função Logaritmica - material teórico.pdf', 'application/pdf', 534043, 91, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão 4 Grandezas elétricas', 'teorico-92', 'Revisão 4 Grandezas elétricas', 'teorico', 'arquivos_material_teorico/PDF-Revisão 4 Grandezas elétricas.pdf', 'application/pdf', 3880213, 92, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Revisão 5 Resistores', 'teorico-93', 'Revisão 5 Resistores', 'teorico', 'arquivos_material_teorico/PDF-Revisão 5 Resistores.pdf', 'application/pdf', 3781248, 93, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Resistores - material teórico', 'teorico-94', 'Resistores - material teórico', 'teorico', 'arquivos_material_teorico/PDF-Resistores - material teórico.pdf', 'application/pdf', 1086723, 94, NOW() FROM `categories` WHERE `slug` = 'estudos-avancados-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-PA - material teorico', 'teorico-95', 'Progressão Aritmética (PA) - material teórico', 'teorico', 'arquivos_material_teorico/PDF-PA - material teorico.pdf', 'application/pdf', 263006, 95, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-PG - material teórico', 'teorico-96', 'Progressão Geométrica (PG) - material teórico', 'teorico', 'arquivos_material_teorico/PDF-PG - material teórico.pdf', 'application/pdf', 269293, 96, NOW() FROM `categories` WHERE `slug` = 'matematica-1ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Trigonometria no triângulo: material teórico', 'teorico-97', 'Trigonometria no triângulo: material teórico', 'teorico', 'arquivos_material_teorico/PDF-Trigonometria no triângulo: material teórico.pdf', 'application/pdf', 854524, 97, NOW() FROM `categories` WHERE `slug` = 'matematica-2ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Estatística: material teórico', 'teorico-98', 'Estatística: material teórico', 'teorico', 'arquivos_material_teorico/PDF-Estatística: material teórico.pdf', 'application/pdf', 852800, 98, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;
INSERT IGNORE INTO `attachments` (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `mime_type`, `tamanho`, `ordem`, `created_at`) SELECT id, 'PDF-Geometria Espacial: material teórico', 'teorico-99', 'Geometria Espacial: material teórico', 'teorico', 'arquivos_material_teorico/PDF-Geometria Espacial: material teórico.pdf', 'application/pdf', 809548, 99, NOW() FROM `categories` WHERE `slug` = 'matematica-3ano' LIMIT 1;

-- Posts: Livros Autorais (11 títulos) com links diretos HTTPS reais e vídeos separados
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A Matemática do Ensino Médio na Prova Paulista', 'livro-39', 'Se você quer conquistar uma vaga nas maiores universidades do país, precisa treinar com questões que realmente fazem diferença e aprender a resolvê-las com estratégia, clareza e segurança. Este livro reúne 60 questões de Matemática da Prova Paulista, todas resolvidas e comentadas com explicações objetivas, passo a passo claro e observações que evidenciam as habilidades exigidas.', 'https://www.amazon.com.br/dp/B0G4GXLSHD', 'https://youtu.be/kyI4IEXCZSQ', '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/dp/B0G4GXLSHD"}]', NULL, '/assets/images/livros/A Matemática do Ensino Médio na Prova Paulista.jpg', 1, 'publicado', 1, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A Matemática do Ensino Médio com uso do Software MAXIMA', 'livro-23', 'Abordagem prática da matemática do ensino médio utilizando o software MAXIMA.', 'https://www.amazon.com.br/Matem%C3%A1tica-Ensino-Software-MAXIMA-Cole%C3%A7%C3%A3o-ebook/dp/B0G4F9WFTN', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/Matem%C3%A1tica-Ensino-Software-MAXIMA-Cole%C3%A7%C3%A3o-ebook/dp/B0G4F9WFTN"}]', 'E-book Kindle', '/assets/images/livros/A Matemática do Ensino Médio com uso do Software MAXIMA.jpg', 1, 'publicado', 2, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A Física da Prova Paulista nas 3 Séries do Ensino Médio', 'livro-30', 'Conteúdo completo de Física abordado nas provas paulistas das três séries.', 'https://www.amazon.com.br/F%C3%ADsica-Paulista-S%C3%A9ries-Ensino-Matem%C3%A1tica-ebook/dp/B0FCCYYG51', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/F%C3%ADsica-Paulista-S%C3%A9ries-Ensino-Matem%C3%A1tica-ebook/dp/B0FCCYYG51"}]', 'E-book Kindle', '/assets/images/livros/A Física da Prova Paulista nas 3 Séries do Ensino Médio (A Matemática e a Física do Ensino Médio na Prova Paulista).jpg', 1, 'publicado', 3, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Cálculo com Geometria Analítica no software MAXIMA', 'livro-24', 'Integração de Cálculo e Geometria Analítica utilizando ferramentas computacionais.', 'https://www.amazon.com.br/dp/B0G4F7GGFV', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/dp/B0G4F7GGFV"}]', NULL, '/assets/images/livros/Cálculo com Geometria Analítica no software MAXIMA (Coleção Matemática com o Software MAXIMA.jpg', 1, 'publicado', 4, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A Matemática da Prova Paulista na 1ª série do Ensino Médio', 'livro-27', 'Material preparatório e de revisão focado na Prova Paulista para o 1º ano.', 'https://www.amazon.com.br/Matem%C3%A1tica-Prova-Paulista-Ensino-F%C3%ADsica-ebook/dp/B0F2B9YTFV', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/Matem%C3%A1tica-Prova-Paulista-Ensino-F%C3%ADsica-ebook/dp/B0F2B9YTFV"}]', 'E-book Kindle', '/assets/images/livros/A Matemática da Prova Paulista na 1ª série do Ensino Médio.jpg', 0, 'publicado', 5, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A matemática da Prova Paulista na 2ª série do Ensino Médio', 'livro-28', 'Material preparatório e de revisão focado na Prova Paulista para o 2º ano.', 'https://www.amazon.com.br/matem%C3%A1tica-Paulista-Ensino-Matem%C3%A1tica-F%C3%ADsica-ebook/dp/B0F2B89KN8', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/matem%C3%A1tica-Paulista-Ensino-Matem%C3%A1tica-F%C3%ADsica-ebook/dp/B0F2B89KN8"}]', 'E-book Kindle', '/assets/images/livros/A matemática da Prova Paulista na 2ª série do Ensino Médio.jpg', 0, 'publicado', 6, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A matemática da Prova Paulista na 3ª série do Ensino Médio', 'livro-29', 'Material preparatório e de revisão focado na Prova Paulista para o 3º ano.', 'https://www.amazon.com.br/matem%C3%A1tica-Paulista-Ensino-Matem%C3%A1tica-F%C3%ADsica-ebook/dp/B0F2BB4FZR', NULL, '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/matem%C3%A1tica-Paulista-Ensino-Matem%C3%A1tica-F%C3%ADsica-ebook/dp/B0F2BB4FZR"}]', 'E-book Kindle', '/assets/images/livros/A matemática da Prova Paulista na 3ª série do Ensino Médio.jpg', 0, 'publicado', 7, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Cálculo para iniciantes: derivadas e integrais de funções com uma variável real', 'livro-37', 'Integrando a coleção Cálculo para Iniciantes, este volume apresenta os conceitos fundamentais de derivadas e integrais de maneira clara, acessível e progressiva, ideal para quem deseja compreender, de forma definitiva, uma das disciplinas mais desafiadoras da área de exatas.', 'https://www.amazon.com.br/dp/B0G4H43WQX', 'https://www.youtube.com/watch?v=ZGf5WmACDmU', '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/dp/B0G4H43WQX"}]', NULL, '/assets/images/livros/Cálculo para iniciantes: derivadas e integrais de funções com uma variável real.png', 0, 'publicado', 8, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Geometria Analítica para Iniciantes: vetores e suas aplicações', 'livro-38', 'Parte da coleção Cálculo para Iniciantes, este volume apresenta a Geometria Analítica de forma clara, acessível e progressiva, com foco especial no estudo dos vetores, um dos pilares para quem inicia a jornada nas ciências exatas.', 'https://www.amazon.com.br/dp/B0G4H72YY5', 'https://www.youtube.com/watch?v=HSnwGEkvklI', '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/dp/B0G4H72YY5"}]', NULL, '/assets/images/livros/Geometria Analítica para Iniciantes: vetores e suas aplicações.jpg', 0, 'publicado', 9, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Matemágicas: uma aprendizagem matemática encantadora e divertida', 'livro-36', 'Já imaginou adivinhar o número do celular de uma pessoa, ou a data de nascimento dela e até o seu animal preferido em poucos segundos, deixando todos impressionados?', 'https://www.amazon.com.br/Matem%C3%A1gicas-aprendizagem-matem%C3%A1tica-encantadora-divertida-ebook/dp/B0FJG8MVLQ', 'https://www.youtube.com/watch?v=jCJCZJO3n-o', '[{"store":"Amazon Brasil","label":"Comprar na Amazon","url":"https://www.amazon.com.br/Matem%C3%A1gicas-aprendizagem-matem%C3%A1tica-encantadora-divertida-ebook/dp/B0FJG8MVLQ"}]', 'E-book Kindle', '/assets/images/livros/Matemágicas: uma aprendizagem matemática encantadora e divertida.jpg', 0, 'publicado', 10, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `video_url`, `links_compra`, `formato`, `imagem`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Do papel ao Pix: transformações do dinheiro na economia brasileira', 'livro-35', 'Do papel ao Pix explica como o Brasil sobreviveu à hiperinflação dos anos 80 e 90, passou por sucessivas trocas de moeda e até por confisco de contas bancárias, para se tornar uma referência mundial em pagamentos digitais. A obra reconstrói, de forma leve e baseada em ampla pesquisa, a trajetória do dinheiro no país, mostrando como o caos econômico daquelas décadas moldou hábitos financeiros e impulsionou a inovação bancária brasileira.', NULL, 'https://www.youtube.com/watch?v=IELJzlGhJVM', NULL, NULL, '/assets/images/livros/Do papel ao Pix: transformações do dinheiro na economia brasileira.jpg', 0, 'publicado', 11, NOW() FROM `categories` WHERE `slug` = 'livros' LIMIT 1;

-- Tags reais para o catálogo de livros
INSERT IGNORE INTO `tags` (`nome`, `slug`) VALUES
  ('Prova Paulista', 'prova-paulista'),
  ('Software MAXIMA', 'software-maxima'),
  ('Cálculo & GA', 'calculo-e-ga'),
  ('Matemágicas', 'matemagicas'),
  ('Economia', 'economia'),
  ('Física', 'fisica'),
  ('1ª Série EM', '1-serie-em'),
  ('2ª Série EM', '2-serie-em'),
  ('3ª Série EM', '3-serie-em');

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'software-maxima' WHERE p.slug IN ('livro-23', 'livro-24');
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug IN ('prova-paulista') WHERE p.slug IN ('livro-27', 'livro-28', 'livro-29', 'livro-30', 'livro-39');
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '1-serie-em' WHERE p.slug = 'livro-27';
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '2-serie-em' WHERE p.slug = 'livro-28';
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '3-serie-em' WHERE p.slug = 'livro-29';
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'fisica' WHERE p.slug = 'livro-30';
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'calculo-e-ga' WHERE p.slug IN ('livro-24', 'livro-37', 'livro-38');
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'matemagicas' WHERE p.slug = 'livro-36';
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`) SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'economia' WHERE p.slug = 'livro-35';

-- Posts: Cursos Gratuitos Recomendados (5 cursos)
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Matemática Fundamental para o Ensino Médio', 'curso-1', 'Revisão completa dos principais tópicos de matemática: Funções, Logaritmos, Geometria e Trigonometria. Ideal para quem quer reforçar a base antes do vestibular.', 'https://pt.khanacademy.org/math', 0, 'publicado', 1, NOW() FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Física 1: Mecânica Clássica e Leis de Newton', 'curso-2', 'Domine os conceitos de Cinemática e Dinâmica. Aprenda na prática sobre movimento uniforme, acelerado e as forças que regem o universo.', 'https://www.youtube.com/results?search_query=curso+fisica+mecanica', 0, 'publicado', 2, NOW() FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Introdução ao Software MAXIMA', 'curso-3', 'Curso prático para aprender a utilizar o software MAXIMA na resolução de cálculos algébricos, limites, derivadas e plotagem de gráficos complexos.', 'https://maxima.sourceforge.io/', 0, 'publicado', 3, NOW() FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Preparatório Intensivo: Provão Paulista', 'curso-4', 'Curso focado na resolução de questões de exatas das últimas edições da Prova Paulista e vestibulares seriados. Dicas e macetes para a prova.', 'https://www.youtube.com/results?search_query=resolucao+prova+paulista', 0, 'publicado', 4, NOW() FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Pré-Cálculo: Limites e Derivadas', 'curso-5', 'Uma introdução suave aos conceitos de Cálculo Diferencial e Integral para alunos do 3º ano que desejam ingressar em faculdades de Engenharia ou Exatas.', 'https://www.youtube.com/results?search_query=curso+pre+calculo', 0, 'publicado', 5, NOW() FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1;

-- Posts: Curiosidades & Matemágicas (11 itens)
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'O Resultado é Sempre 5', 'curiosidade-1', 'Quer impressionar seus amigos? Peça para eles seguirem estes passos:\r\n1. Pense em um número.\r\n2. Multiplique por 2.\r\n3. Some 10 ao resultado.\r\n4. Divida tudo por 2.\r\n5. Subtraia o número que você pensou originalmente.\r\n\r\nO resultado final será SEMPRE 5!\r\n\r\nExplicação Algébrica:\r\n(2x + 10) / 2 - x \r\n= x + 5 - x \r\n= 5', 1, 'publicado', 1, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Multiplicação Relâmpago por 11', 'curiosidade-2', 'Multiplicar qualquer número de dois dígitos por 11 é muito fácil! Vamos usar 35 x 11 como exemplo.\r\n\r\nPasso 1: Separe os dois dígitos (3 __ 5).\r\nPasso 2: Some eles (3 + 5 = 8).\r\nPasso 3: Coloque a soma no meio dos dígitos originais.\r\n\r\nResultado: 385.\r\n\r\n(Obs: se a soma for 10 ou mais, você adiciona 1 ao primeiro dígito).', 1, 'publicado', 2, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'O Mistério do Número 1089', 'curiosidade-3', 'Siga este algoritmo mágico:\r\n1. Escolha um número de 3 algarismos distintos (ex: 851).\r\n2. Inverta a ordem dos algarismos (158).\r\n3. Subtraia o menor do maior (851 - 158 = 693).\r\n4. Agora pegue esse resultado (693) e inverta ele novamente (396).\r\n5. SOME os dois últimos resultados (693 + 396).\r\n\r\nO resultado será SEMPRE 1089!', 0, 'publicado', 3, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Adivinhando a Idade e o Calçado', 'curiosidade-4', 'Uma conta maluca para descobrir dados de alguém:\r\n\r\n1. Multiplique o número do seu calçado por 5.\r\n2. Some 50.\r\n3. Multiplique o total por 20.\r\n4. Some 1025 (se já fez aniversário este ano) ou 1024 (se ainda não).\r\n5. Subtraia o ano em que você nasceu.\r\n\r\nO resultado terá 4 dígitos: os dois primeiros são o seu calçado e os dois últimos a sua idade!', 0, 'publicado', 4, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, '1 é igual a 0,999...?', 'curiosidade-5', 'Parece mentira, mas matematicamente é verdade! Veja a prova:\r\n\r\nVamos chamar x = 0,999...\r\nSe multiplicarmos por 10, temos: 10x = 9,999...\r\n\r\nAgora, subtraia a primeira equação da segunda:\r\n10x - x = 9,999... - 0,999...\r\n9x = 9\r\nx = 1\r\n\r\nOu seja, 0,999... é apenas outra forma de escrever o número 1.', 0, 'publicado', 5, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'A Fórmula da Pizza', 'curiosidade-6', 'Você sabia que a matemática explica o nome da Pizza?\r\n\r\nImagine uma pizza cilíndrica com raio "Z" e altura "A".\r\nA fórmula do volume do cilindro é: Pi . (raio)² . altura\r\n\r\nSubstituindo as letras:\r\nV = Pi . Z . Z . A\r\nV = PiZZA\r\n\r\nSim, o volume de uma pizza é matematicamente uma PIZZA!', 0, 'publicado', 6, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'O Paradoxo do Aniversário', 'curiosidade-7', 'Em um grupo de apenas 23 pessoas (como uma sala de aula), qual a chance de duas delas fazerem aniversário no mesmo dia?\r\n\r\nA maioria acha que é baixa, mas a matemática prova que a chance é de 50%!\r\n\r\nSe aumentarmos para 57 pessoas, a chance sobe para 99%. Isso acontece porque comparamos cada pessoa com todas as outras, criando milhares de combinações possíveis.', 0, 'publicado', 7, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Multiplicação com os Dedos (Tabuada do 9)', 'curiosidade-8', 'Esqueceu a tabuada do 9? Use as mãos!\r\n\r\n1. Estenda os 10 dedos.\r\n2. Para fazer 9 x 4, abaixe o 4º dedo da esquerda.\r\n3. Conte quantos dedos sobraram à esquerda do dedo abaixado (3).\r\n4. Conte quantos sobraram à direita (6).\r\n\r\nJunte os números: 3 e 6 = 36.\r\nFunciona para qualquer número até 10!', 0, 'publicado', 8, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'O Número de Ouro (Phi)', 'curiosidade-9', 'Existe um número que define a beleza na natureza: 1,618 (Phi).\r\n\r\nEle aparece na proporção do corpo humano, nas espirais das conchas, no miolo do girassol e até nas obras de Leonardo da Vinci.\r\n\r\nQuanto mais as proporções de um rosto se aproximam de 1,618, mais "bonito" nosso cérebro o considera instintivamente.', 0, 'publicado', 9, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Por que dividimos por zero dá erro?', 'curiosidade-10', 'Se você tentar dividir 10 por 0 na calculadora, dá erro. Por quê?\r\n\r\nA divisão é o inverso da multiplicação. \r\nEx: 10 / 2 = 5, porque 5 x 2 = 10.\r\n\r\nAgora tente 10 / 0 = X.\r\nIsso significaria que X vezes 0 teria que dar 10.\r\nMas qualquer número vezes 0 é 0. Nunca será 10.\r\n\r\nPor isso, a divisão por zero é "Indefinida" na matemática.', 0, 'publicado', 10, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;
INSERT IGNORE INTO `posts` (`category_id`, `titulo`, `slug`, `conteudo`, `destaque`, `status`, `ordem`, `created_at`) SELECT id, 'Descobrindo se vocês são almas gêmeas', 'curiosidade-12', 'É bem simples! Para isso, precisamos de uma calculadora.\r\nColoque a idade do seu/sua crush. (Ex: 40)\r\nAdicione 00. (Ex: 4000)\r\nSubtraia seu ano de nascimento. (Ex: 4000 - 1990)\r\nAgora, adicione o ano atual. (Ex: 4000 - 1990 + 2025)\r\n\r\nSe o resultado for a idade dele(a) e a sua, vocês são almas gêmeas! (Ex: 4035 , a idade dele(a) e a minha) \r\n', 0, 'publicado', 12, NOW() FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1;

SET FOREIGN_KEY_CHECKS = 1;
