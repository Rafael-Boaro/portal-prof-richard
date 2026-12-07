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
