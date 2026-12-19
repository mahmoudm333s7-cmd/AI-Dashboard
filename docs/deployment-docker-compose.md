# NextTake production deployment (Docker Compose)

This is a self-hosted deployment template for a Linux VPS with Docker Engine and the Docker Compose plugin. It is not a hosted deployment and does not provision a VPS, DNS, Google credentials, or backups.

## Included services
- Next.js frontend
- FastAPI backend (runs Alembic migrations before startup)
- PostgreSQL 16
- Redis 7 with persistence and password
- Celery worker
- Exactly one Celery Beat scheduler
- Caddy reverse proxy with automatic HTTPS

PostgreSQL and Redis are internal-only and are not published to the host. Caddy is the only public ingress. The Caddy container uses a fixed private IP so FastAPI can safely trust its forwarded client IP for rate limiting.

## Before starting
1. Provision a Linux VPS and install Docker Engine + Compose plugin.
2. Point the domain's A/AAAA records to the VPS and allow inbound TCP 80/443 (and UDP 443 if desired).
3. Copy `.env.production.example` to `.env.production` and replace the domain, infrastructure passwords, and Caddy email. Use strong URL-safe passwords.
4. Copy `.env.backend.production.example` to `.env.backend.production` and add the backend secrets (OAuth, Gemini, YouTube, encryption keys). Keep both files out of Git.
5. Generate `SECRET_KEY` and `OAUTH_TOKEN_ENCRYPTION_KEY`; store both in a password manager/secret vault and back up the encryption key separately.
6. Configure Google Cloud OAuth with the exact callback `https://YOUR_DOMAIN/api/v1/oauth/youtube/callback`; set the production domain, privacy and terms URLs, consent screen, and required scopes.
7. Verify the configured quota ceilings against the actual Google Cloud and AI Studio quotas. Gemini defaults to `gemini-3.5-flash-lite` (the old `gemini-2.5-flash` was retired on 2026-12-01); app caps are 1 request/minute, 2/user/day and 20/project/day, resetting at Pacific midnight. These are application safeguards, not provider-granted quota. Confirm the live project/model limits in AI Studio because limits vary by model, tier and project.
8. Complete the Privacy Policy / Terms placeholders and legal review before inviting non-team users.

## Start
```bash
docker compose --env-file .env.production -f docker-compose.production.yml config
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
docker compose --env-file .env.production -f docker-compose.production.yml ps
```

The API container runs `alembic upgrade head` before Uvicorn starts. Celery Beat is deployed as a single service; do not scale it horizontally. The worker can be scaled after measuring queue depth and provider quota usage.

## Verify
```bash
docker compose --env-file .env.production -f docker-compose.production.yml logs -f api worker beat
```
- Open `https://YOUR_DOMAIN` and verify the NextTake landing page.
- Check `https://YOUR_DOMAIN/api/v1/health`.
- Create a test account, accept both policies, and connect a test channel.
- Run a first Analytics sync and confirm the Overview displays stored owner-authorized reports.
- Verify Google OAuth callback and cookie behavior over HTTPS.
- Verify only the Caddy service publishes ports; database and Redis must remain private.

## Operations
- Keep `.env.production` out of Git and restrict file permissions (`chmod 600 .env.production`).
- Use provider snapshots/PITR for PostgreSQL and run the isolated restore drill in `backup-restore-runbook.md`.
- Back up `OAUTH_TOKEN_ENCRYPTION_KEY` separately; database backups alone are insufficient.
- Monitor `api`, `worker`, `beat`, disk space, PostgreSQL, Redis, Celery queue depth, sync failures, and quota counters.
- Before deploying a new version, take a database backup. Roll back application images only when compatible with the current Alembic revision.
- To stop: `docker compose --env-file .env.production -f docker-compose.production.yml down`. Do not add `-v` unless intentionally deleting persistent data.
