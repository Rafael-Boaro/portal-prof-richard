-- Migração 007: Posts (substitui livro_insert, cursos, matemagicas)
-- Rollback: DROP TABLE IF EXISTS post_tag; DROP TABLE IF EXISTS posts;

CREATE TABLE IF NOT EXISTS `posts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `admin_id` INT UNSIGNED DEFAULT NULL,  -- quem criou
  `titulo` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(280) NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `conteudo` LONGTEXT DEFAULT NULL,      -- rich text / markdown
  `link_externo` VARCHAR(600) DEFAULT NULL, -- Amazon, YouTube etc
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
