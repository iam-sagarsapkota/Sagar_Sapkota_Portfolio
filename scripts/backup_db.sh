#!/usr/bin/env bash
# Nightly encrypted PostgreSQL backup → private Cloudflare R2 bucket.
#
#   Cron (on the VPS, as the deploy user):
#     15 3 * * *  cd /srv/portfolio && ./scripts/backup_db.sh >> /var/log/portfolio-backup.log 2>&1
#
# Needs in .env (never committed):
#   BACKUP_AGE_RECIPIENT   age public key (age1…). The private key is kept OFF the server.
#   R2_BACKUP_BUCKET       a PRIVATE bucket (not the public media bucket)
#   R2_ACCOUNT_ID, R2_BACKUP_ACCESS_KEY_ID, R2_BACKUP_SECRET_ACCESS_KEY  (token scoped to that bucket)
# 30-day retention: add an R2 lifecycle rule "delete objects after 30 days" on the bucket.
set -euo pipefail

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

: "${BACKUP_AGE_RECIPIENT:?set BACKUP_AGE_RECIPIENT}"
: "${R2_BACKUP_BUCKET:?set R2_BACKUP_BUCKET}"
command -v age >/dev/null || { echo "install age (apt install age)"; exit 1; }

stamp=$(date -u +%Y%m%dT%H%M%SZ)
file="portfolio-${stamp}.sql.gz.age"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

docker compose -f compose.prod.yml exec -T db \
  pg_dump --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  | gzip -9 \
  | age -r "$BACKUP_AGE_RECIPIENT" > "$tmp/$file"

# Refuse to upload an obviously broken dump.
[ "$(stat -c %s "$tmp/$file")" -gt 1024 ] || { echo "backup too small, aborting"; exit 1; }

docker run --rm -v "$tmp:/backup:ro" \
  -e AWS_ACCESS_KEY_ID="$R2_BACKUP_ACCESS_KEY_ID" \
  -e AWS_SECRET_ACCESS_KEY="$R2_BACKUP_SECRET_ACCESS_KEY" \
  -e AWS_DEFAULT_REGION=auto \
  amazon/aws-cli:latest s3 cp "/backup/$file" "s3://${R2_BACKUP_BUCKET}/db/$file" \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" --only-show-errors

echo "$(date -u +%FT%TZ) uploaded db/$file"
