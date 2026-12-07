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
