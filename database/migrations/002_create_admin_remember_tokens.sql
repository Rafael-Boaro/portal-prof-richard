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
