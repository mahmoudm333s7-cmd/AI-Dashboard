#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

: "\${BACKUP_PASSPHRASE_FILE:?Set BACKUP_PASSPHRASE_FILE to a protected GPG passphrase file}"
: "\${BACKUP_DIR:=/var/backups/nexttake}"
[[ -r "$BACKUP_PASSPHRASE_FILE" ]] || { echo "Passphrase file is not readable." >&2; exit 1; }

umask 077
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_FILE="$BACKUP_DIR/nexttake-$STAMP.dump.gpg"

docker compose --env-file .env.production -f docker-compose.production.yml exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' \
  | gpg --batch --yes --pinentry-mode loopback --symmetric --cipher-algo AES256 --s2k-mode 3 --passphrase-file "$BACKUP_PASSPHRASE_FILE" --output "$BACKUP_FILE"

sha256sum "$BACKUP_FILE" > "$BACKUP_FILE.sha256"
find "$BACKUP_DIR" -type f -name 'nexttake-*.dump.gpg' -mtime +30 -delete
find "$BACKUP_DIR" -type f -name 'nexttake-*.dump.gpg.sha256' -mtime +30 -delete

echo "Encrypted PostgreSQL backup created: $BACKUP_FILE"
echo "Copy this encrypted file and its .sha256 checksum to off-site storage."
