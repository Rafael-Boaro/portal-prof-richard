-- Migração 005: Categorias (substitui tabela materias + tipos de conteúdo)
-- Rollback: DROP TABLE IF EXISTS categories;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `tipo` ENUM('disciplina','colecao') NOT NULL DEFAULT 'disciplina',
  -- tipo 'disciplina': Matemática/Física/Estudos Avançados por série
  -- tipo 'colecao': Livros, Curiosidades, Cursos
  `serie` TINYINT UNSIGNED DEFAULT NULL,  -- 1, 2, 3 ou NULL para coleções
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_slug` (`slug`),
  KEY `idx_tipo_serie` (`tipo`, `serie`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dados iniciais: disciplinas (vindas da tabela materias legada)
-- ATENÇÃO: a tabela legada usa 'Matematica', 'Fisica', 'Estudos Avançados' (sem acento em Mat/Fis).
-- A coluna nome_materia_legado serve de referência para o JOIN na migração 010.
INSERT IGNORE INTO `categories` (`nome`, `slug`, `tipo`, `serie`, `ordem`) VALUES
('Matemática', 'matematica-1ano', 'disciplina', 1, 1),
('Física',     'fisica-1ano',     'disciplina', 1, 2),
('Estudos Avançados', 'estudos-avancados-1ano', 'disciplina', 1, 3),
('Matemática', 'matematica-2ano', 'disciplina', 2, 1),
('Física',     'fisica-2ano',     'disciplina', 2, 2),
('Estudos Avançados', 'estudos-avancados-2ano', 'disciplina', 2, 3),
('Matemática', 'matematica-3ano', 'disciplina', 3, 1),
('Física',     'fisica-3ano',     'disciplina', 3, 2),
('Estudos Avançados', 'estudos-avancados-3ano', 'disciplina', 3, 3),
('Livros',          'livros',           'colecao', NULL, 10),
('Curiosidades',    'curiosidades',     'colecao', NULL, 11),
('Cursos Gratuitos','cursos-gratuitos', 'colecao', NULL, 12);
