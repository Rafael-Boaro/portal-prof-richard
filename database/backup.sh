#!/bin/bash
# Script de backup obrigatório ANTES de qualquer migração
# Uso: bash database/backup.sh
#
# Requer: mysqldump instalado, .env com DB_HOST/DB_USERNAME/DB_PASSWORD/DB_DATABASE

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

# Carrega variáveis do .env (ignora comentários e linhas vazias)
if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    source <(grep -v '^\s*#' "$ENV_FILE" | grep -v '^\s*$')
    set +a
else
    echo "[ERRO] Arquivo .env não encontrado em: $ENV_FILE" >&2
    exit 1
fi

# Valida variáveis obrigatórias
for VAR in DB_HOST DB_USERNAME DB_PASSWORD DB_DATABASE; do
    if [ -z "${!VAR:-}" ]; then
        echo "[ERRO] Variável $VAR não definida no .env" >&2
        exit 1
    fi
done

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="$SCRIPT_DIR/backups"
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[$(date '+%H:%M:%S')] Iniciando backup do banco '$DB_DATABASE'..."

mysqldump \
  -h "$DB_HOST" \
  -u "$DB_USERNAME" \
  -p"$DB_PASSWORD" \
  --single-transaction \
  --routines \
  --triggers \
  --set-gtid-purged=OFF \
  "$DB_DATABASE" | gzip > "$BACKUP_FILE"

echo "[$(date '+%H:%M:%S')] Backup criado: $BACKUP_FILE"
echo "[$(date '+%H:%M:%S')] Tamanho: $(du -sh "$BACKUP_FILE" | cut -f1)"
