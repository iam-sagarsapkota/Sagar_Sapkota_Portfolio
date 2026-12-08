#!/usr/bin/env bash
# Restore an encrypted backup made by backup_db.sh.
#
#   ./scripts/restore_db.sh portfolio-20261209T031500Z.sql.gz.age /path/to/age-identity.txt [--yes]
#
# The file may be a local path or an object name in R2_BACKUP_BUCKET/db/.
# Test this at least once before launch and then quarterly (spec §9.7).
set -euo pipefail

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

src="${1:?backup file or object name}"
identity="${2:?path to the age identity (private key) file}"
confirm="${3:-}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

if [ -f "$src" ]; then
  cp "$src" "$tmp/backup.age"
else
  docker run --rm -v "$tmp:/backup" \
    -e AWS_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID" \
    -e AWS_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY" \
    -e AWS_DEFAULT_REGION=auto \
    amazon/aws-cli:latest s3 cp "s3://${R2_BACKUP_BUCKET}/db/$src" /backup/backup.age \
    --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" --only-show-errors
fi

# Decrypt + decompress first, so a bad key or corrupt file fails before anything is dropped.
age -d -i "$identity" "$tmp/backup.age" | gunzip > "$tmp/backup.sql"
echo "Backup decrypted: $(wc -l < "$tmp/backup.sql") lines."

if [ "$confirm" != "--yes" ]; then
  read -r -p "This REPLACES the database '$POSTGRES_DB'. Type the database name to continue: " answer
  [ "$answer" = "$POSTGRES_DB" ] || { echo "aborted"; exit 1; }
fi

docker compose -f compose.prod.yml stop backend
docker compose -f compose.prod.yml exec -T db psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d postgres \
  -c "DROP DATABASE IF EXISTS \"$POSTGRES_DB\" WITH (FORCE);" -c "CREATE DATABASE \"$POSTGRES_DB\";"
docker compose -f compose.prod.yml exec -T db psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB" < "$tmp/backup.sql"
docker compose -f compose.prod.yml start backend
echo "Restore complete."
