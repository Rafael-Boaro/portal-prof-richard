-- Migração 016: Tabelas de analytics anônimo (LGPD, sem cookies e sem IP puro)
-- Rollback: DROP TABLE IF EXISTS analytics_book_events; DROP TABLE IF EXISTS analytics_daily_books; DROP TABLE IF EXISTS analytics_page_dedupe; DROP TABLE IF EXISTS analytics_daily_devices; DROP TABLE IF EXISTS analytics_daily_sources; DROP TABLE IF EXISTS analytics_daily_pages; DROP TABLE IF EXISTS analytics_daily_visitors; DROP TABLE IF EXISTS analytics_daily_summary;

SET NAMES utf8mb4;

-- 1. Agregado diário geral (permanente, sem dados identificáveis)
CREATE TABLE IF NOT EXISTS `analytics_daily_summary` (
  `dia` DATE NOT NULL,
  `visitors` INT UNSIGNED NOT NULL DEFAULT 0,
  `pageviews` INT UNSIGNED NOT NULL DEFAULT 0,
  `book_opens` INT UNSIGNED NOT NULL DEFAULT 0,
  `store_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
  `funnel_saw_book` INT UNSIGNED NOT NULL DEFAULT 0,
  `funnel_clicked_store` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`dia`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Visitantes únicos por dia (hash rotativo diário HMAC-SHA256; retenção máxima 14 meses)
CREATE TABLE IF NOT EXISTS `analytics_daily_visitors` (
  `dia` DATE NOT NULL,
  `visitor_hash` CHAR(64) NOT NULL,
  `first_path` VARCHAR(180) NOT NULL,
  `referrer_source` VARCHAR(40) NOT NULL DEFAULT 'direto',
  `device_type` ENUM('mobile','desktop','tablet') NOT NULL DEFAULT 'desktop',
  `saw_book` TINYINT(1) NOT NULL DEFAULT 0,
  `clicked_store` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`dia`, `visitor_hash`),
  KEY `idx_adv_dia_source` (`dia`, `referrer_source`),
  KEY `idx_adv_dia_device` (`dia`, `device_type`),
  KEY `idx_adv_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Visualizações agregadas por dia e rota (permanente)
CREATE TABLE IF NOT EXISTS `analytics_daily_pages` (
  `dia` DATE NOT NULL,
  `rota` VARCHAR(180) NOT NULL,
  `views` INT UNSIGNED NOT NULL DEFAULT 0,
  `unique_visitors` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`dia`, `rota`),
  KEY `idx_adp_rota_dia` (`rota`, `dia`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Origens de tráfego agregadas por dia (permanente)
CREATE TABLE IF NOT EXISTS `analytics_daily_sources` (
  `dia` DATE NOT NULL,
  `source` VARCHAR(40) NOT NULL,
  `visitors` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`dia`, `source`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Dispositivos agregados por dia (permanente)
CREATE TABLE IF NOT EXISTS `analytics_daily_devices` (
  `dia` DATE NOT NULL,
  `device_type` ENUM('mobile','desktop','tablet') NOT NULL,
  `visitors` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`dia`, `device_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Controle de deduplicação (30 min por página/visitante) e rate limit diário (limpeza automática > 24h)
CREATE TABLE IF NOT EXISTS `analytics_page_dedupe` (
  `visitor_hash` CHAR(64) NOT NULL,
  `rota` VARCHAR(180) NOT NULL,
  `hits_today` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `last_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`visitor_hash`, `rota`),
  KEY `idx_apd_last_seen` (`last_seen_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Agregado diário por livro (aberturas + cliques em lojas; permanente)
CREATE TABLE IF NOT EXISTS `analytics_daily_books` (
  `dia` DATE NOT NULL,
  `post_id` INT UNSIGNED NOT NULL,
  `opens` INT UNSIGNED NOT NULL DEFAULT 0,
  `store_clicks` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`dia`, `post_id`),
  KEY `idx_adb_post_dia` (`post_id`, `dia`),
  CONSTRAINT `fk_adb_post` FOREIGN KEY (`post_id`)
    REFERENCES `posts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Eventos brutos de abertura de livro (retenção máxima 14 meses)
CREATE TABLE IF NOT EXISTS `analytics_book_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` INT UNSIGNED NOT NULL,
  `tipo` ENUM('abrir') NOT NULL DEFAULT 'abrir',
  `origem` VARCHAR(60) DEFAULT NULL,
  `visitor_hash` CHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_abe_post_created` (`post_id`, `created_at`),
  KEY `idx_abe_hash_post_created` (`visitor_hash`, `post_id`, `created_at`),
  KEY `idx_abe_created` (`created_at`),
  CONSTRAINT `fk_abe_post` FOREIGN KEY (`post_id`)
    REFERENCES `posts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
