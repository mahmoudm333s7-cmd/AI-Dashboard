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
