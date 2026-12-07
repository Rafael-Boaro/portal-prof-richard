-- Migração 011: Mensagens recebidas pelo formulário de contato público
-- Rollback: DROP TABLE IF EXISTS contact_messages;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `tipo` ENUM('aluno','professor','responsavel','visitante') NOT NULL DEFAULT 'aluno',
  `assunto` VARCHAR(200) NOT NULL DEFAULT 'Contato pelo Portal',
  `mensagem` TEXT NOT NULL,
  `ip` VARCHAR(45) NOT NULL,
  `lida` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lida_created` (`lida`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
