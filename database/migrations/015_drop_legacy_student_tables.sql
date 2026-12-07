-- Migração 015: Remove tabelas legadas de login/cadastro e chat de alunos (D02 / LGPD)
-- Rollback: Sem rollback automático (dados de alunos/chat descontinuados; restaure via backup se necessário).

DROP TABLE IF EXISTS `mensagens`;
DROP TABLE IF EXISTS `usuarios_profr`;
