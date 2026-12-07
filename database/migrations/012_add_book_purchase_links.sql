-- Migração 012: Adiciona coluna JSON/TEXT para até 4 links de compra por livro
-- Rollback: ALTER TABLE posts DROP COLUMN links_compra;

SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'posts'
    AND COLUMN_NAME = 'links_compra'
);

SET @ddl := IF(
  @col_exists = 0,
  'ALTER TABLE `posts` ADD COLUMN `links_compra` TEXT DEFAULT NULL AFTER `link_externo`',
  'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
