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
