-- Migração 010: Migração de dados do banco legado para o novo esquema
-- ============================================================
-- IMPORTANTE: Execute APÓS todas as migrações 001–009
-- IMPORTANTE: Execute backup ANTES desta migração:
--             bash database/backup.sh
-- ============================================================
--
-- Notas sobre o banco legado (estrutura anterior do portal):
--
--   usuarios_profr : cargo=1 → admin | status_conta IN ('ativo','pendente','banido')
--   materias       : colunas nome_materia, serie_materia (NÃO nome/serie)
--   pdf_insert     : materia com valores 'Matematica','Fisica','Estudos Avançados'
--                    (sem acento em Matemática/Física — JOIN usa mapeamento explícito)
--   pdf_teorico    : mesma estrutura de pdf_insert
--   livro_insert   : id_livro parte de 23 (não sequencial) — slug usa id para evitar colisão
--   cursos         : id_curso sequencial (1–5)
--   matemagicas    : id_matemagica não-sequencial (1–12, falta 11) — slug usa id
--
-- Estratégia de slug único:
--   Usamos CONCAT(slug_base, '-', id_legado) para TODOS os registros migrados,
--   eliminando colisões de nomes similares sem depender de lógica extra.
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 1. Migrar administradores
--    Apenas cargo=1 e NÃO banidos
--    A senha já é bcrypt compatível com password_verify()
-- ============================================================
INSERT INTO `admins` (`nome`, `email`, `senha`, `ativo`, `created_at`)
SELECT
  `nome`,
  `email`,
  `senha`,
  CASE WHEN `status_conta` = 'ativo' THEN 1 ELSE 0 END,
  NOW()
FROM `usuarios_profr`
WHERE `cargo` = 1
  AND `status_conta` != 'banido'
ON DUPLICATE KEY UPDATE
  `nome`  = VALUES(`nome`),
  `ativo` = VALUES(`ativo`);

-- ============================================================
-- 2. Migrar listas de exercícios (pdf_insert → attachments, tipo='lista')
--
--    JOIN via mapeamento explícito de nome_materia legado ↔ slug da categoria nova:
--      'Matematica'      → slug LIKE 'matematica-%ano'
--      'Fisica'          → slug LIKE 'fisica-%ano'
--      'Estudos Avançados' → slug LIKE 'estudos-avancados-%ano'
--
--    Slug do attachment: 'lista-' + id_pdf (garante unicidade absoluta)
-- ============================================================
INSERT INTO `attachments`
  (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `ordem`, `created_at`)
SELECT
  c.`id`                                                    AS category_id,
  p.`nome`,
  CONCAT('lista-', p.`id_pdf`)                              AS slug,
  p.`descricao`,
  'lista'                                                   AS tipo,
  p.`caminhoPDF`                                            AS filename,
  p.`id_pdf`                                                AS ordem,
  NOW()
FROM `pdf_insert` p
JOIN `categories` c ON (
  c.`tipo`  = 'disciplina'
  AND c.`serie` = p.`serie`
  AND c.`slug`  = CONCAT(
        CASE p.`materia`
          WHEN 'Matematica'       THEN 'matematica'
          WHEN 'Fisica'           THEN 'fisica'
          WHEN 'Estudos Avançados' THEN 'estudos-avancados'
          ELSE LOWER(p.`materia`)
        END,
        '-', p.`serie`, 'ano'
      )
);

-- ============================================================
-- 3. Migrar material teórico (pdf_teorico → attachments, tipo='teorico')
--    Slug: 'teorico-' + id_pdf (garante unicidade absoluta)
-- ============================================================
INSERT INTO `attachments`
  (`category_id`, `nome`, `slug`, `descricao`, `tipo`, `filename`, `ordem`, `created_at`)
SELECT
  c.`id`                                                    AS category_id,
  p.`nome`,
  CONCAT('teorico-', p.`id_pdf`)                            AS slug,
  p.`descricao`,
  'teorico'                                                 AS tipo,
  p.`caminhoPDF`                                            AS filename,
  p.`id_pdf`                                                AS ordem,
  NOW()
FROM `pdf_teorico` p
JOIN `categories` c ON (
  c.`tipo`  = 'disciplina'
  AND c.`serie` = p.`serie`
  AND c.`slug`  = CONCAT(
        CASE p.`materia`
          WHEN 'Matematica'       THEN 'matematica'
          WHEN 'Fisica'           THEN 'fisica'
          WHEN 'Estudos Avançados' THEN 'estudos-avancados'
          ELSE LOWER(p.`materia`)
        END,
        '-', p.`serie`, 'ano'
      )
);

-- ============================================================
-- 4. Migrar livros (livro_insert → posts, categoria 'livros')
--    Slug: 'livro-' + id_livro (garante unicidade; ids começam em 23)
-- ============================================================
INSERT INTO `posts`
  (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `imagem`, `status`, `ordem`, `created_at`)
SELECT
  (SELECT `id` FROM `categories` WHERE `slug` = 'livros' LIMIT 1) AS category_id,
  l.`nome`                                                          AS titulo,
  CONCAT('livro-', l.`id_livro`)                                   AS slug,
  l.`descricao`,
  l.`link`,
  l.`caminhoIMAGE`,
  'publicado',
  l.`id_livro`                                                     AS ordem,
  NOW()
FROM `livro_insert` l;

-- ============================================================
-- 5. Migrar cursos (cursos → posts, categoria 'cursos-gratuitos')
--    Slug: 'curso-' + id_curso (garante unicidade)
-- ============================================================
INSERT INTO `posts`
  (`category_id`, `titulo`, `slug`, `descricao`, `link_externo`, `status`, `ordem`, `created_at`)
SELECT
  (SELECT `id` FROM `categories` WHERE `slug` = 'cursos-gratuitos' LIMIT 1) AS category_id,
  c.`titulo`,
  CONCAT('curso-', c.`id_curso`)                                             AS slug,
  c.`descricao`,
  c.`link`,
  'publicado',
  c.`id_curso`                                                               AS ordem,
  NOW()
FROM `cursos` c;

-- ============================================================
-- 6. Migrar matemágicas (matemagicas → posts, categoria 'curiosidades')
--    Slug: 'curiosidade-' + id_matemagica (garante unicidade; id 11 não existe no dump)
-- ============================================================
INSERT INTO `posts`
  (`category_id`, `titulo`, `slug`, `conteudo`, `status`, `ordem`, `created_at`)
SELECT
  (SELECT `id` FROM `categories` WHERE `slug` = 'curiosidades' LIMIT 1) AS category_id,
  m.`titulo`,
  CONCAT('curiosidade-', m.`id_matemagica`)                              AS slug,
  m.`resposta`                                                           AS conteudo,
  'publicado',
  m.`id_matemagica`                                                      AS ordem,
  NOW()
FROM `matemagicas` m;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- Verificações pós-migração (execute manualmente para confirmar)
-- ============================================================
-- SELECT 'admins'      AS tabela, COUNT(*) AS total FROM admins;
-- SELECT 'attachments' AS tabela, COUNT(*) AS total FROM attachments;
-- SELECT 'posts'       AS tabela, COUNT(*) AS total FROM posts;
-- SELECT tipo, COUNT(*) FROM attachments GROUP BY tipo;
-- SELECT c.slug, COUNT(a.id) AS qtd FROM categories c LEFT JOIN attachments a ON a.category_id = c.id GROUP BY c.id;
-- SELECT slug, COUNT(*) AS dup FROM attachments GROUP BY slug HAVING dup > 1;
-- SELECT slug, COUNT(*) AS dup FROM posts       GROUP BY slug HAVING dup > 1;
