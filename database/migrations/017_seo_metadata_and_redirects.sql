-- Migração 017: Campos SEO, metadados estruturados de livros (Schema.org), textos de temas e redirecionamentos 301 de slug
-- Rollback: DROP TABLE IF EXISTS slug_redirects; ALTER TABLE posts DROP COLUMN moeda, DROP COLUMN preco, DROP COLUMN num_paginas, DROP COLUMN data_publicacao, DROP COLUMN editora, DROP COLUMN isbn, DROP COLUMN imagem_alt, DROP COLUMN seo_description, DROP COLUMN seo_title; ALTER TABLE attachments DROP COLUMN seo_description, DROP COLUMN seo_title; ALTER TABLE tags DROP COLUMN seo_description, DROP COLUMN seo_title, DROP COLUMN descricao;

SET NAMES utf8mb4;

-- Helper idempotente para colunas em posts
SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'seo_title');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `seo_title` VARCHAR(120) DEFAULT NULL AFTER `subtitulo`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'seo_description');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `seo_description` VARCHAR(200) DEFAULT NULL AFTER `seo_title`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'imagem_alt');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `imagem_alt` VARCHAR(255) DEFAULT NULL AFTER `imagem`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'isbn');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `isbn` VARCHAR(32) DEFAULT NULL AFTER `formato`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'editora');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `editora` VARCHAR(120) DEFAULT NULL AFTER `isbn`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'data_publicacao');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `data_publicacao` DATE DEFAULT NULL AFTER `editora`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'num_paginas');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `num_paginas` SMALLINT UNSIGNED DEFAULT NULL AFTER `data_publicacao`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'preco');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `preco` DECIMAL(10,2) DEFAULT NULL AFTER `num_paginas`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'moeda');
SET @sql := IF(@c = 0, 'ALTER TABLE `posts` ADD COLUMN `moeda` CHAR(3) NOT NULL DEFAULT ''BRL'' AFTER `preco`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Colunas SEO em attachments (páginas /materiais/{slug})
SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attachments' AND COLUMN_NAME = 'seo_title');
SET @sql := IF(@c = 0, 'ALTER TABLE `attachments` ADD COLUMN `seo_title` VARCHAR(120) DEFAULT NULL AFTER `descricao`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attachments' AND COLUMN_NAME = 'seo_description');
SET @sql := IF(@c = 0, 'ALTER TABLE `attachments` ADD COLUMN `seo_description` VARCHAR(200) DEFAULT NULL AFTER `seo_title`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Colunas editoriais/SEO em tags (landing pages /livros/tema/{tag})
SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tags' AND COLUMN_NAME = 'descricao');
SET @sql := IF(@c = 0, 'ALTER TABLE `tags` ADD COLUMN `descricao` TEXT DEFAULT NULL AFTER `slug`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tags' AND COLUMN_NAME = 'seo_title');
SET @sql := IF(@c = 0, 'ALTER TABLE `tags` ADD COLUMN `seo_title` VARCHAR(120) DEFAULT NULL AFTER `descricao`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

SET @c := (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tags' AND COLUMN_NAME = 'seo_description');
SET @sql := IF(@c = 0, 'ALTER TABLE `tags` ADD COLUMN `seo_description` VARCHAR(200) DEFAULT NULL AFTER `seo_title`', 'SELECT 1');
PREPARE st FROM @sql; EXECUTE st; DEALLOCATE PREPARE st;

-- Redirecionamentos 301 automáticos ao alterar slug de livro ou material
CREATE TABLE IF NOT EXISTS `slug_redirects` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `old_path` VARCHAR(280) NOT NULL,
  `new_path` VARCHAR(280) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_old_path` (`old_path`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Configurações SEO opcionais (verificação GSC, Bing Webmaster e Analytics)
INSERT IGNORE INTO `settings` (`chave`, `valor`) VALUES
  ('seo_gsc_verification',  ''),
  ('seo_bing_verification', ''),
  ('seo_analytics_id',      '');

-- Descrições introdutórias iniciais das coleções temáticas (100% editáveis no admin)
UPDATE `tags`
SET `descricao` = 'Livros com questões resolvidas e comentadas de Matemática e Física voltadas à preparação para a Prova Paulista nas três séries do Ensino Médio.'
WHERE `slug` = 'prova-paulista' AND (`descricao` IS NULL OR `descricao` = '');

UPDATE `tags`
SET `descricao` = 'Obras da coleção voltada ao ensino prático de Matemática, Cálculo e Geometria Analítica com apoio do software livre de computação algébrica MAXIMA.'
WHERE `slug` = 'software-maxima' AND (`descricao` IS NULL OR `descricao` = '');

UPDATE `tags`
SET `descricao` = 'Volumes introdutórios e aplicados de Cálculo Diferencial, Integral e Geometria Analítica com explicações progressivas para vestibulandos e universitários.'
WHERE `slug` = 'calculo-e-ga' AND (`descricao` IS NULL OR `descricao` = '');

UPDATE `tags`
SET `descricao` = 'Desafios numéricos, truques algébricos e curiosidades matemáticas para aprender e ensinar Matemática de forma envolvente.'
WHERE `slug` = 'matemagicas' AND (`descricao` IS NULL OR `descricao` = '');

UPDATE `tags`
SET `descricao` = 'Leitura acessível sobre a trajetória do dinheiro, da inflação e da inovação financeira no Brasil.'
WHERE `slug` = 'economia' AND (`descricao` IS NULL OR `descricao` = '');

UPDATE `tags`
SET `descricao` = 'Obras e revisões dirigidas de Física para o Ensino Médio, com foco em provas seriadas e vestibulares.'
WHERE `slug` = 'fisica' AND (`descricao` IS NULL OR `descricao` = '');
