# Production deployment checklist

## Database migrations

Install backend requirements, configure the production environment, then run:

```bash
cd backend
alembic upgrade head
```

Set `AUTO_CREATE_DB_SCHEMA=false` in production so application startup never attempts implicit schema creation. The initial `20261217_0001` migration is a bootstrap: it creates missing mapped tables but does not alter pre-existing tables. Review the actual database schema before rollout; future schema changes must be explicit Alembic revisions and must never edit this bootstrap revision.

## Scheduled sync

Run one Celery Beat process and one or more Celery workers as separate services (see `docs/scheduled-sync.md`). Redis must be durable/available and shared by the API, Beat, and workers. Do not run Beat in each API replica.

## Security controls

- Use PostgreSQL with TLS and a least-privilege database user.
- Use a private Redis instance with authentication/TLS and network isolation.
- Set `RATE_LIMIT_ENABLED=true` and `RATE_LIMIT_FAIL_CLOSED=true` in production. The middleware keys client IP from the ASGI connection; set TRUSTED_PROXY_IPS to the exact ingress proxy IPs only when the proxy overwrites X-Forwarded-For, and never trust arbitrary forwarded headers.
- Set exact HTTPS frontend origins in `BACKEND_CORS_ORIGINS`; never use wildcard origins with credentials.\n- Browser sessions use HttpOnly access cookies plus a double-submit CSRF cookie/header. Set `COOKIE_SECURE=true` in production. Use `COOKIE_SAMESITE=none` only when frontend and API are genuinely cross-site; this automatically requires Secure cookies. Prefer same-site subdomains with `lax` where possible.
- Set a strong random `SECRET_KEY` and a separate Fernet `OAUTH_TOKEN_ENCRYPTION_KEY`. Store secrets in the deployment secret manager, not source control.
- Use HTTPS end-to-end, restrict ingress, rotate secrets with a planned token re-encryption strategy, and enable database backups/restore drills.
- Configure Google OAuth consent screen, verified redirect URI, and only read-only scopes. Test with a controlled channel before enabling scheduled jobs.
- Configure alerting for worker failures, Redis/database outages, OAuth reauthorization, and repeated 429/5xx responses.

- Authentication lifecycle events (registration, successful/failed login, logout) are recorded without passwords, tokens, or raw email addresses. Audit metadata is purged after the configured retention period (default 180 days) by a daily Celery task.

## Release gate

This branch adds HttpOnly-cookie/CSRF browser sessions, a bootstrap migration, and Redis-backed rate limiting. Expanded audit coverage beyond authentication, continuous dependency audit monitoring (CI enforces npm audit; latest scan reports zero vulnerabilities), schema-drift review, and live OAuth/worker verification are still required before production release. Do not expose the service publicly until those gates are completed.
