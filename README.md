# NextTake — YouTube Creator Analytics

A bilingual (Arabic/English), RTL-first dashboard evolving from public YouTube channel exploration into a read-only, multi-user social analytics platform.

## Project status

| Phase | Scope | Status |
| --- | --- | --- |
| 0–1 | Registration/login, demo mode, CI and base application | Implemented; production verification pending |
| 2 | Security baseline, CORS, HttpOnly cookies and audit events | Implemented; production configuration pending |
| 3 | YouTube Data API v3 public channel/video integration | Implemented with shared Redis cache and quota guards |
| 4 | Owner-authorized YouTube Analytics ingestion and historical storage | Implemented; real Google account validation pending |
| 5 | OAuth account linking, token encryption, scheduled sync and retention purge | Implemented in code; worker/Beat deployment and live validation pending |
| 6 | Overview and raw daily analytics views | Implemented; custom derived metrics intentionally gated by YouTube policy approval |
| 7 | AI insights and launch controls | AI implementation present; YouTube-data insights disabled until required policy approval |

All pull requests remain subject to review. No feature branch should be merged into `main` without explicit approval.

## Current capabilities

### Public YouTube analysis
- Public channel lookup by YouTube handle, channel ID, or supported channel URL.
- Channel metadata and public counters.
- Recent uploads through the channel uploads playlist.
- Public video views, likes and comments where YouTube makes them available.
- Server-side API key, validation, bounded page size, request timeouts, safe error mapping, shared Redis cache and project/per-user quota guards.
- Dashboard at `/youtube` with loading, error and empty states.

Public Data API counters are not YouTube Studio analytics. The application does not label them as reach, impressions, retention, watch time or revenue. Missing counters remain `null`, not zero.

### User accounts
- Registration and login pages.
- Backend JWT authentication.
- Dashboard route guard (unless explicit demo mode is enabled).
- Sign-out control.
- Each protected backend endpoint must scope data to the authenticated user.

Browser authentication uses HttpOnly session cookies with a CSRF double-submit token. Production still requires HTTPS, exact-origin CORS, secure cookie configuration, and live end-to-end verification.

### Owner-authorized YouTube linking
- Google OAuth authorization-code flow.
- One-time state validation and PKCE (S256).
- Read-only scopes: `youtube.readonly` and `yt-analytics.readonly`.
- Encrypted server-side access and refresh tokens using Fernet.
- User-scoped channel listing and disconnect with a provider-revocation attempt.
- A connection without a refresh token is explicitly marked `limited_session`.
- Successful OAuth linking queues an initial analytics sync; the user can still trigger a manual sync if background authorization is unavailable.

This integration is not live-tested until Google OAuth credentials and the exact redirect URI are configured.

### Statistical engine

- Raw daily views, subscribers gained, and subscribers lost are stored and displayed directly from YouTube Analytics.
- Custom aggregates, net/cumulative calculations, descriptive statistics, and AI interpretations of YouTube data remain disabled until the project accepts the required YouTube analytics/derived-metrics policy amendment.
The backend service at `backend/app/services/statistics_service.py` calculates:
- Average and Median.
- Sample Standard Deviation and Variance.
- Quartiles, IQR and Coefficient of Variation.
- Trimmed Average and Tukey outlier detection.
- Public Engagement Rate.
- Lifetime views-per-day average (not a daily historical time series).

Missing values are excluded, zero is retained as a valid observation, and sample size is returned. The statistical service remains available in code, but its API route and UI are gated behind `YOUTUBE_DERIVED_METRICS_APPROVED=true`; do not enable this until the YouTube policy amendment/approval is confirmed.

## Configure public YouTube Data API

1. Create/select a project in Google Cloud Console.
2. Enable **YouTube Data API v3**.
3. Create an API key and restrict it to YouTube Data API v3.
4. Copy `.env.example` to `backend/.env` and set `YOUTUBE_API_KEY`.
5. Keep the key in the backend environment only. Never expose it through a `NEXT_PUBLIC_*` variable or commit it.
6. Restart the backend.

If the key is absent, public lookup endpoints return HTTP 503. CI does not need a live key.

## Configure owner-authorized YouTube OAuth

1. In Google Cloud Console, enable **YouTube Data API v3** and **YouTube Analytics API**.
2. Configure the OAuth consent screen. During development, add your Google account as a test user while the app is in Testing.
3. Create an OAuth Client ID of type **Web application**.
4. Add this exact Authorized redirect URI:
   `http://localhost:8000/api/v1/oauth/youtube/callback`
5. In `backend/.env`, set:
   - `GOOGLE_OAUTH_CLIENT_ID`
   - `GOOGLE_OAUTH_CLIENT_SECRET`
   - `GOOGLE_OAUTH_REDIRECT_URI=http://localhost:8000/api/v1/oauth/youtube/callback`
   - `OAUTH_TOKEN_ENCRYPTION_KEY`
   - `FRONTEND_BASE_URL=http://localhost:3000`
6. Generate a Fernet key:
   `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`
7. Keep the OAuth client secret and encryption key only in the backend environment. Never send them to the frontend or commit them.

The app requests read-only access only. It does not ask for publishing, editing or monetization permissions. Google OAuth verification may be required before public launch. Do not repeatedly force new refresh-token grants; Google applies refresh-token issuance limits.

If Google does not return a refresh token, the connection is marked `limited_session`. It can use the current short-lived access token but cannot support reliable background sync after it expires.

## API routes

### Public YouTube Data API
- `GET /api/v1/youtube/channel?handle=@GoogleDevelopers`
- `GET /api/v1/youtube/channel?handle=CHANNEL_ID`
- `GET /api/v1/youtube/videos?channel_id=CHANNEL_ID&limit=10`

The video limit is constrained to 1–50. Upload retrieval uses `channels.list`, `playlistItems.list`, and `videos.list`; it deliberately avoids `search.list` for channel upload retrieval.

### Owner OAuth
- `POST /api/v1/oauth/youtube/authorize` — authenticated; returns a Google authorization URL.
- `GET /api/v1/oauth/youtube/callback` — Google redirect URI; validates one-time state and PKCE.
- `GET /api/v1/oauth/youtube/connections` — authenticated; lists only the current user's linked channels and never returns tokens.
- `DELETE /api/v1/oauth/youtube/connections/{connection_id}` — authenticated; deletes local credentials and attempts Google revocation.

### Owner analytics and historical reports
- `POST /api/v1/youtube/analytics/{connection_id}/sync?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD` — manually imports up to 365 days of owner-authorized daily reports and top-video metrics.
- `GET /api/v1/youtube/analytics/{connection_id}/growth` — returns raw daily views/subscribers gained/lost. Monthly aggregates, net changes and cumulative values are omitted unless the derived-metrics approval flag is enabled.
- `GET /api/v1/youtube/analytics/{connection_id}/top-videos?start_date=...&end_date=...` — returns the video rows from the exact stored YouTube Analytics report, ordered by the provider's views field.
- `GET /api/v1/youtube/analytics/{connection_id}/statistics?start_date=...&end_date=...` — disabled with HTTP 403 until the project has accepted the required derived-metrics policy amendment.
- `GET /api/v1/youtube/analytics/{connection_id}/sync-runs` — sync history and status.
- `GET /api/v1/youtube/analytics/{connection_id}/insights?start_date=...&end_date=...` — disabled with HTTP 403 until policy approval.
- `POST /api/v1/youtube/analytics/{connection_id}/insights/generate?start_date=...&end_date=...` — disabled with HTTP 403 until policy approval; after approval, explicitly user-triggered and budget-limited.

YouTube Analytics daily report dates are defined in Pacific Time (PT), which is UTC-7 or UTC-8 depending on daylight saving time. Analytics processing typically introduces 48–72 hours of latency, so the latest complete report may be several days behind today. NextTake uses the IANA `America/Los_Angeles` zone to calculate report-date defaults, preserves provider-defined dates, and labels the timezone; it does not shift daily dates to the viewer's timezone. Missing dates are not filled with zeros. The Overview displays the latest raw report day and a daily views chart; custom aggregates and video statistics remain disabled until policy approval.

## Local development

Requirements: Node.js 22+, Python 3.12+.

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
cp ../.env.example .env            # set SECRET_KEY and provider configuration
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev                        # http://localhost:3000
```

Open `http://localhost:3000/register` to create a user, then visit `/integrations` to link a YouTube channel.



### Optional AI insights
The Gemini-backed YouTube insight implementation is present but intentionally disabled by default. YouTube's current Developer Policies require the API project to accept the applicable analytics/derived-metrics amendment (and any required use-case approval) before creating derived metrics or AI interpretations from YouTube API data. Keep `YOUTUBE_DERIVED_METRICS_APPROVED=false` until that process is complete. Once approved, the feature is explicitly user-triggered and protected by Redis budgets (default app caps: 1 request/minute and 2/user/day, 20/project/day, resetting at Pacific midnight). The default model is `gemini-3.5-flash-lite`; Google retired `gemini-2.5-flash` on December 1, 2026. These are app-side caps, not a promise of provider free-tier availability; check the active limits for the exact Google AI Studio project before launch.

## Data freshness, quota and historical limitations

The public Data API cache is shared through Redis and defaults to 10 minutes; it is not a historical store. A configurable project-wide 8,000-unit safety budget is enforced across API replicas, with per-user public lookup limits (5/minute, 100/day) and manual sync limits (1/minute, 3/day). Gemini-backed calls use `gemini-3.5-flash-lite` by default and have app-side per-user/project caps (1/minute, 2/user/day, 20/project/day), aligned to the provider's Pacific-midnight reset. YouTube Analytics reports are not real-time and commonly lag by 48–72 hours; the manual sync UI defaults its end date to three days ago. Owner analytics are stored in daily and period-specific video tables. Manual sync accepts one 365-day window per request; older history can be backfilled in separate windows. Scheduled sync is implemented as a Celery task with a Celery Beat schedule, but it only runs in production when a worker and exactly one Beat scheduler are actually deployed. Automatic multi-year backfill is not implemented. Growth charts start at the earliest date actually returned and stored from YouTube Analytics; the app does not fabricate points back to channel creation.

YouTube daily/monthly analytics use provider-defined reporting dates and timezone semantics. Preserve the provider timezone and date range when storing and aggregating reports.

## MVP launch readiness

The current launch plan, five-creator beta protocol, Google verification checklist, privacy/terms drafts, backup/restore runbook, and Docker deployment guide are maintained under `docs/`:
- `docs/nexttake-mvp-launch-plan.md`
- `docs/beta-validation.md`
- `docs/google-api-compliance-checklist.md`
- `docs/privacy-policy-draft.md`
- `docs/terms-of-service-draft.md`
- `docs/backup-restore-runbook.md`
- `docs/deployment-docker-compose.md`

Production remains blocked until credentials, hosting, legal operator/contact details, Google verification decisions, real-channel E2E tests, and a successful restore drill are completed. A repository change cannot provision cloud infrastructure or perform a restore without the selected provider's credentials and an isolated database.

## Production gaps
- Provision and verify the production frontend, API, PostgreSQL, Redis, Celery worker and one Celery Beat scheduler.
- Configure Google OAuth credentials, production redirect URIs, verified branding, and any required scope review.
- Publish a reviewed Privacy Policy and Terms page, replace all legal/support placeholders, and require recorded user acceptance before API features are enabled.
- Complete five observed creator sessions and resolve all P0/P1 findings.
- Verify backup restore into an isolated database and test OAuth encryption-key recovery.
- Validate provider quotas against live Google Cloud / Gemini project limits; app-side caps are conservative safeguards, not a replacement for provider quotas.
- Keep `YOUTUBE_DERIVED_METRICS_APPROVED=false` until the YouTube analytics/derived-metrics policy amendment is accepted for the project. Raw daily API values remain available; custom aggregates/statistics and AI insights based on YouTube API data stay disabled until then.
- Run production E2E, tenant-isolation, revocation, failure-mode, and mobile tests.
- Configure monitoring, alerting, incident response, and a deletion/revocation workflow.

## Platform data policy

The platform is read-only. Public data comes from documented provider APIs. Private analytics require explicit owner consent through the provider's official OAuth flow. An API key is not owner consent. See [the data access policy](docs/platform-data-access-policy.md) and [the seven-stage architecture plan](docs/social-analytics-architecture.md).

## Official references

- [YouTube Data API authentication](https://developers.google.com/youtube/data/guides/authentication)
- [YouTube Analytics API authorization](https://developers.google.com/youtube/reporting/guides/authorization)
- [YouTube Analytics reports.query](https://developers.google.com/youtube/analytics/reference/reports/query)
- [Google OAuth 2.0 for web server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
- [YouTube Data API overview](https://developers.google.com/youtube/data/getting-started)
- [YouTube Data API quota calculator](https://developers.google.com/youtube/data/determine_quota_cost)
