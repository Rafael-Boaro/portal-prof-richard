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
