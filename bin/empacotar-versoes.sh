#!/usr/bin/env bash
set -euo pipefail

# Empacota duas versões prontas para deploy em hospedagem compartilhada (Hostinger):
#   releases/portal-richard_SEM-BOT_AAAA-MM-DD.zip  (a partir da tag v-sem-bot)
#   releases/portal-richard_COM-BOT_AAAA-MM-DD.zip  (a partir da tag v-com-bot)
#
# Exclui .env, .git, node_modules, storage/pdfs, public/uploads, releases e dumps .sql.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v git >/dev/null 2>&1; then
  echo "Erro: git não encontrado." >&2
  exit 1
fi
if ! command -v zip >/dev/null 2>&1; then
  echo "Erro: zip não encontrado. Instale o pacote 'zip'." >&2
  exit 1
fi

DATE_STAMP="$(date +%Y-%m-%d)"
OUT_DIR="${ROOT_DIR}/releases"
mkdir -p "$OUT_DIR"

pack_tag() {
  local TAG="$1"
  local LABEL="$2"
  local ZIP_FILE="${OUT_DIR}/portal-richard_${LABEL}_${DATE_STAMP}.zip"

  if ! git rev-parse -q --verify "refs/tags/${TAG}" >/dev/null; then
    echo "Erro: tag Git '${TAG}' não existe." >&2
    exit 1
  fi

  local TMP_DIR
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "${TMP_DIR:-}"' RETURN

  echo "==> Exportando tag ${TAG} (${LABEL})..."
  git archive --format=tar "$TAG" | tar -x -C "$TMP_DIR"

  # Remove diretórios e arquivos que nunca devem ir para o zip de deploy
  rm -rf \
    "${TMP_DIR}/.git" \
    "${TMP_DIR}/.env" \
    "${TMP_DIR}/frontend/node_modules" \
    "${TMP_DIR}/vendor" \
    "${TMP_DIR}/releases" \
    "${TMP_DIR}/database/backups"

  # Limpa PDFs, uploads e cache (mantendo estrutura vazia e .htaccess/.gitkeep)
  mkdir -p "${TMP_DIR}/storage/pdfs" "${TMP_DIR}/storage/logs" "${TMP_DIR}/storage/cache" "${TMP_DIR}/storage/uploads" "${TMP_DIR}/public/uploads"
  find "${TMP_DIR}/storage/pdfs" -mindepth 1 ! -name '.gitkeep' -delete 2>/dev/null || true
  find "${TMP_DIR}/storage/cache" -mindepth 1 ! -name '.gitkeep' -delete 2>/dev/null || true
  find "${TMP_DIR}/storage/logs" -mindepth 1 ! -name '.gitkeep' -delete 2>/dev/null || true
  find "${TMP_DIR}/public/uploads" -mindepth 1 ! -name '.htaccess' -delete 2>/dev/null || true

  # Remove eventuais dumps .sql avulsos na raiz (mantendo database/migrations e database/seed_completo.sql)
  find "${TMP_DIR}" -maxdepth 1 -name '*.sql' -delete 2>/dev/null || true

  # Garante que o zip antigo do mesmo dia seja substituído limpo
  rm -f "$ZIP_FILE"
  (cd "$TMP_DIR" && zip -qr "$ZIP_FILE" .)

  local SIZE_HUMAN
  SIZE_HUMAN="$(du -h "$ZIP_FILE" | awk '{print $1}')"
  echo "    Gerado: ${ZIP_FILE} (${SIZE_HUMAN})"
}

pack_tag "v-sem-bot" "SEM-BOT"
pack_tag "v-com-bot" "COM-BOT"

echo ""
echo "Pacotes prontos em: ${OUT_DIR}"
ls -lh "${OUT_DIR}/portal-richard_"*"_${DATE_STAMP}.zip"
