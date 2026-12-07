-- Migração 013: Evolui catálogo de livros (subtitulo, video_url, formato, N links_compra HTTPS e tags reais)
-- Rollback: DELETE FROM post_tag WHERE post_id IN (SELECT id FROM posts WHERE slug LIKE 'livro-%'); ALTER TABLE posts DROP COLUMN formato, DROP COLUMN video_url, DROP COLUMN subtitulo;

SET NAMES utf8mb4;

-- 1. Coluna subtitulo
SET @col_sub := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'subtitulo'
);
SET @ddl_sub := IF(@col_sub = 0, 'ALTER TABLE `posts` ADD COLUMN `subtitulo` VARCHAR(255) DEFAULT NULL AFTER `titulo`', 'SELECT 1');
PREPARE stmt FROM @ddl_sub; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Coluna video_url
SET @col_vid := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'video_url'
);
SET @ddl_vid := IF(@col_vid = 0, 'ALTER TABLE `posts` ADD COLUMN `video_url` VARCHAR(600) DEFAULT NULL AFTER `link_externo`', 'SELECT 1');
PREPARE stmt FROM @ddl_vid; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 3. Coluna formato (ex.: E-book Kindle, Impresso e E-book)
SET @col_fmt := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'posts' AND COLUMN_NAME = 'formato'
);
SET @ddl_fmt := IF(@col_fmt = 0, 'ALTER TABLE `posts` ADD COLUMN `formato` VARCHAR(120) DEFAULT NULL AFTER `links_compra`', 'SELECT 1');
PREPARE stmt FROM @ddl_fmt; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 4. Migra vídeos reais do YouTube que estavam em link_externo para video_url
UPDATE `posts`
SET `video_url` = `link_externo`,
    `link_externo` = NULL
WHERE (`video_url` IS NULL OR `video_url` = '')
  AND (`link_externo` LIKE '%youtube.com%' OR `link_externo` LIKE '%youtu.be%')
  AND `category_id` = (SELECT `id` FROM `categories` WHERE `slug` = 'livros' LIMIT 1);

-- 5. Restaura URLs diretas reais da Amazon nos livros 36, 37, 38 e 39 (vindas do catálogo real da V3)
UPDATE `posts` SET `link_externo` = 'https://www.amazon.com.br/Matem%C3%A1gicas-aprendizagem-matem%C3%A1tica-encantadora-divertida-ebook/dp/B0FJG8MVLQ'
WHERE `slug` = 'livro-36' AND (`link_externo` IS NULL OR `link_externo` = '');

UPDATE `posts` SET `link_externo` = 'https://www.amazon.com.br/dp/B0G4H43WQX'
WHERE `slug` = 'livro-37' AND (`link_externo` IS NULL OR `link_externo` = '');

UPDATE `posts` SET `link_externo` = 'https://www.amazon.com.br/dp/B0G4H72YY5'
WHERE `slug` = 'livro-38' AND (`link_externo` IS NULL OR `link_externo` = '');

UPDATE `posts` SET `link_externo` = 'https://www.amazon.com.br/dp/B0G4GXLSHD'
WHERE `slug` = 'livro-39' AND (`link_externo` IS NULL OR `link_externo` = '');

-- 6. Popula links_compra em JSON apenas com links diretos HTTPS reais (sem URLs de busca falsas)
UPDATE `posts`
SET `links_compra` = JSON_ARRAY(
  JSON_OBJECT(
    'store', 'Amazon Brasil',
    'label', 'Comprar na Amazon',
    'url', `link_externo`
  )
)
WHERE `category_id` = (SELECT `id` FROM `categories` WHERE `slug` = 'livros' LIMIT 1)
  AND (`links_compra` IS NULL OR `links_compra` = '')
  AND `link_externo` LIKE 'https://www.amazon.com.br/%';

-- 7. Preenche formato verificável pelos links oficiais (-ebook/dp/) mantendo editável no admin
UPDATE `posts`
SET `formato` = 'E-book Kindle'
WHERE `category_id` = (SELECT `id` FROM `categories` WHERE `slug` = 'livros' LIMIT 1)
  AND `formato` IS NULL
  AND `link_externo` LIKE '%-ebook/dp/%';

-- 8. Normaliza destaques e ordenação inicial caso nenhum livro esteja marcado como destaque
SET @has_featured_books := (
  SELECT COUNT(*) FROM `posts`
  WHERE `category_id` = (SELECT `id` FROM `categories` WHERE `slug` = 'livros' LIMIT 1)
    AND `destaque` = 1
);

UPDATE `posts` SET `destaque` = 1, `ordem` = 1 WHERE `slug` = 'livro-39' AND @has_featured_books = 0;
UPDATE `posts` SET `destaque` = 1, `ordem` = 2 WHERE `slug` = 'livro-23' AND @has_featured_books = 0;
UPDATE `posts` SET `destaque` = 1, `ordem` = 3 WHERE `slug` = 'livro-30' AND @has_featured_books = 0;
UPDATE `posts` SET `destaque` = 1, `ordem` = 4 WHERE `slug` = 'livro-24' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 5  WHERE `slug` = 'livro-27' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 6  WHERE `slug` = 'livro-28' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 7  WHERE `slug` = 'livro-29' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 8  WHERE `slug` = 'livro-37' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 9  WHERE `slug` = 'livro-38' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 10 WHERE `slug` = 'livro-36' AND @has_featured_books = 0;
UPDATE `posts` SET `ordem` = 11 WHERE `slug` = 'livro-35' AND @has_featured_books = 0;

-- 9. Cria tags reais de catálogo literário no banco (substituindo inferBookTag no código)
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

-- Vincula tags reais aos livros existentes
INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'software-maxima' WHERE p.slug IN ('livro-23', 'livro-24');

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'prova-paulista' WHERE p.slug IN ('livro-27', 'livro-28', 'livro-29', 'livro-30', 'livro-39');

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '1-serie-em' WHERE p.slug = 'livro-27';

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '2-serie-em' WHERE p.slug = 'livro-28';

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = '3-serie-em' WHERE p.slug = 'livro-29';

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'fisica' WHERE p.slug = 'livro-30';

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'calculo-e-ga' WHERE p.slug IN ('livro-24', 'livro-37', 'livro-38');

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'matemagicas' WHERE p.slug = 'livro-36';

INSERT IGNORE INTO `post_tag` (`post_id`, `tag_id`)
SELECT p.id, t.id FROM `posts` p JOIN `tags` t ON t.slug = 'economia' WHERE p.slug = 'livro-35';
