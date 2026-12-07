#!/bin/bash
# Roda todas as migrações em ordem numérica (001–015)
# Uso: bash database/run_migrations.sh
#
# Para banco novo sem tabelas legadas, prefira:
#   mysql -h HOST -u USER -p BANCO < database/seed_completo.sql
#
# SEMPRE faça backup antes: bash database/backup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    source <(grep -v '^\s*#' "$ENV_FILE" | grep -v '^\s*$')
    set +a
else
    echo "[ERRO] Arquivo .env não encontrado em: $ENV_FILE" >&2
    exit 1
fi

for VAR in DB_HOST DB_USERNAME DB_PASSWORD DB_DATABASE; do
    if [ -z "${!VAR:-}" ]; then
        echo "[ERRO] Variável $VAR não definida no .env" >&2
        exit 1
    fi
done

MIGRATIONS_DIR="$SCRIPT_DIR/migrations"

echo "========================================"
echo " Portal Prof. Richard — Migrações SQL"
echo " Banco: $DB_DATABASE @ $DB_HOST"
echo "========================================"
echo ""

DB_PORT="${DB_PORT:-3306}"

if command -v mysql >/dev/null 2>&1; then
    MYSQL_BIN=(mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USERNAME" -p"$DB_PASSWORD")
elif command -v mariadb >/dev/null 2>&1; then
    MYSQL_BIN=(mariadb -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USERNAME" -p"$DB_PASSWORD")
elif command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' | grep -qx 'portal-db'; then
    MYSQL_BIN=(docker exec -i portal-db mariadb -u "$DB_USERNAME" -p"$DB_PASSWORD")
else
    echo "[ERRO] Cliente mysql/mariadb não encontrado no PATH nem no container portal-db." >&2
    exit 1
fi

HAS_LEGACY=$("${MYSQL_BIN[@]}" -N -s "$DB_DATABASE" -e "SHOW TABLES LIKE 'livro_insert';" 2>/dev/null || true)
POSTS_COUNT=$("${MYSQL_BIN[@]}" -N -s "$DB_DATABASE" -e "SELECT COUNT(*) FROM posts;" 2>/dev/null || echo "0")

ERROS=0

for f in "$MIGRATIONS_DIR"/[0-9]*.sql; do
    NOME=$(basename "$f")
    if [ "$NOME" = "010_migrate_data.sql" ]; then
        if [ -z "$HAS_LEGACY" ]; then
            printf "→ %-45s ↷ PULADA (tabelas legadas ausentes; use database/seed_completo.sql se for banco novo)\n" "$NOME"
            continue
        fi
        if [ "${POSTS_COUNT:-0}" -gt 0 ]; then
            printf "→ %-45s ↷ PULADA (dados legados já migrados em posts)\n" "$NOME"
            continue
        fi
    fi
    printf "→ %-45s " "$NOME"
    if "${MYSQL_BIN[@]}" \
        --default-character-set=utf8mb4 \
        "$DB_DATABASE" < "$f" 2>&1; then
        echo "✓ OK"
    else
        echo "✗ ERRO"
        ERROS=$((ERROS + 1))
    fi
done

echo ""
if [ "$ERROS" -eq 0 ]; then
    echo "=== Todas as migrações concluídas com sucesso ==="
else
    echo "=== $ERROS migração(ões) com erro — verifique o log acima ===" >&2
    exit 1
fi
