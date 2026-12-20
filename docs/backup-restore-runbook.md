# Backup and restore runbook

> A backup is not considered verified until a restore into an isolated target database succeeds and the restored data is checked.

## Before production
- Use managed PostgreSQL automated backups with point-in-time recovery where available.
- Set and document RPO/RTO targets.
- Encrypt backups and restrict access to named operators.
- Back up the OAuth token-encryption key separately using a secure secret manager. A database backup without the matching Fernet key cannot restore usable OAuth connections.
- Define retention and deletion handling consistent with YouTube API policies.
- Never commit dumps, credentials, or encryption keys to Git.

## Restore drill (isolated target only)
1. Create a temporary PostgreSQL database with no production application traffic.
2. Restore the latest encrypted backup into that isolated database using the provider's documented restore procedure.
3. Deploy the exact application migration version matching the backup; do not blindly run newer destructive migrations.
4. Run `alembic current` and confirm the expected revision.
5. Compare row counts for users, YouTube OAuth connections, channel metadata, daily analytics, video-period metrics, sync runs, and AI insights against the backup manifest.
6. Run read-only smoke queries for one test tenant and confirm its connections and analytics are present.
7. Verify foreign-key/cascade integrity and application startup against the restored database.
8. If authorized, test decryption of one designated test OAuth credential using the backed-up key. Do not print tokens or use a real user's token in logs.
9. Record restore start/end, source backup identifier, migration revision, row-count results, failures, and operator sign-off.
10. Destroy the isolated target securely after evidence is captured.

## Release checklist
- [ ] Automated backup schedule enabled.
- [ ] Encryption and access restrictions verified.
- [ ] OAuth encryption key recovery tested.
- [ ] Restore drill completed successfully.
- [ ] Restore evidence stored outside the database.
- [ ] RPO/RTO targets documented.


## Automated encrypted backup and isolated restore drill

The repository includes:
- `scripts/backup-postgres.sh`: streams a custom-format `pg_dump` through GPG AES-256 encryption, writes a SHA-256 checksum, and prunes local encrypted backups older than 30 days.
- `scripts/restore-drill.sh`: verifies the checksum, decrypts the dump directly into an isolated `db-restore` container under the Compose `restore` profile, runs schema/table checks, and removes the temporary container. It does not touch the production database or production volume.

Requirements on the VPS: Docker Compose, GPG, `sha256sum`, a protected passphrase file, and an off-site destination for copying encrypted backup files. Keep the GPG passphrase and `OAUTH_TOKEN_ENCRYPTION_KEY` in separate secure storage.

Example:
```bash
export BACKUP_PASSPHRASE_FILE=/root/.secrets/nexttake-backup-passphrase
export BACKUP_DIR=/var/backups/nexttake
bash scripts/backup-postgres.sh
bash scripts/restore-drill.sh /var/backups/nexttake/nexttake-YYYYMMDDTHHMMSSZ.dump.gpg
```

For a daily 02:00 UTC host cron schedule, add a line like the following after replacing the repository path and secret-file location:

```cron
0 2 * * * BACKUP_PASSPHRASE_FILE=/root/.secrets/nexttake-backup-passphrase BACKUP_DIR=/var/backups/nexttake /bin/bash /opt/nexttake/scripts/backup-postgres.sh >> /var/log/nexttake-backup.log 2>&1
```

Monitor the cron result and disk space, and copy encrypted backup files plus their checksums to off-site storage. A local-only backup is not sufficient for disaster recovery.

A successful script exit is not the final sign-off by itself. Compare the restored Alembic revision, table counts and representative user/connection/report counts with the source backup, then record the drill date and result. Repeat after material schema/backup changes. Do not claim backups are tested until an actual restore has passed.
