# Scheduled YouTube Analytics Sync

## Runtime

The scheduler is a separate Celery Beat process and the ingestion runs in Celery workers. Do not start Beat inside FastAPI or start more than one Beat instance for the same deployment. Multiple workers are supported; Redis `SET NX` locks serialize work per channel.

```bash
cd backend
celery -A app.workers.celery_app:celery_app worker --loglevel=INFO
celery -A app.workers.celery_app:celery_app beat --loglevel=INFO
```

Both processes require the same `DATABASE_URL`, `REDIS_URL`, Google OAuth configuration, and `OAUTH_TOKEN_ENCRYPTION_KEY` as the API. Redis is required for the worker broker and distributed locks.

## Policy and behavior

- Only channels with an active owner-consented OAuth connection and an encrypted refresh token are scheduled. Public API-key access is never used for private analytics.
- Each scheduled pass fetches a bounded window. Initial sync defaults to the most recent 30 reportable days; later runs re-fetch a two-day overlap to absorb delayed corrections.
- The report end date is three days behind UTC today to avoid incomplete recent Analytics data.
- Missing dates and metrics are never fabricated. Existing rows are idempotently updated by the existing unique keys.
- Per-connection Redis locks have a 30-minute TTL and are released with compare-and-delete. Jobs acknowledge late and use a worker prefetch of one.
- A connection without refresh-token consent is not eligible for unattended sync. Expired/revoked credentials are marked for reauthorization.
- Sync history is stored in `youtube_sync_runs`; inspect it through the existing authenticated sync-runs endpoint.

## Configuration

`YOUTUBE_SYNC_INTERVAL_HOURS` controls the Beat interval (default 6, 1–24); `YOUTUBE_SYNC_INITIAL_LOOKBACK_DAYS` defaults to 30; `YOUTUBE_SYNC_MAX_WINDOW_DAYS` defaults to 365.
