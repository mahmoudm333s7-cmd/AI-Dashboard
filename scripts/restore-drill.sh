#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BACKUP_FILE="\${1:?Usage: restore-drill.sh /path/to/nexttake-backup.dump.gpg}"
: "\${BACKUP_PASSPHRASE_FILE:?Set BACKUP_PASSPHRASE_FILE to a protected GPG passphrase file}"
[[ -r "$BACKUP_FILE" ]] || { echo "Backup file not found/readable: $BACKUP_FILE" >&2; exit 1; }
[[ -r "$BACKUP_FILE.sha256" ]] || { echo "Backup checksum file is missing." >&2; exit 1; }
[[ -r "$BACKUP_PASSPHRASE_FILE" ]] || { echo "Passphrase file is not readable." >&2; exit 1; }

sha256sum -c "$BACKUP_FILE.sha256"

COMPOSE=(docker compose --env-file .env.production -f docker-compose.production.yml --profile restore)
"\${COMPOSE[@]}" up -d db-restore

ready=0
for attempt in $(seq 1 40); do
  if "\${COMPOSE[@]}" exec -T db-restore sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 2
done
if [[ "$ready" != "1" ]]; then
  echo "Isolated restore database did not become ready." >&2
  exit 1
fi

gpg --batch --pinentry-mode loopback --decrypt --passphrase-file "$BACKUP_PASSPHRASE_FILE" "$BACKUP_FILE" \
  | "\${COMPOSE[@]}" exec -T db-restore sh -c 'pg_restore --exit-on-error --clean --if-exists --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

echo "Restored Alembic revision:"
"\${COMPOSE[@]}" exec -T db-restore sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -Atc "SELECT version_num FROM alembic_version;"'

echo "Restored public table count:"
"\${COMPOSE[@]}" exec -T db-restore sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = current_schema();"'

echo "Restored user count:"
"\${COMPOSE[@]}" exec -T db-restore sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -Atc "SELECT count(*) FROM users;"'

"\${COMPOSE[@]}" rm -sf db-restore
echo "Restore drill completed in isolated volume. Inspect counts against the source before recording PASS."
echo "To remove isolated data after review: docker volume rm nexttake_restore_test_data"
