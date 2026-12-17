# Social Analytics Platform — implementation plan

## Product definition
A multi-user, read-only social analytics SaaS. Users sign up, connect eligible accounts through official authorization, and view provider-sourced metrics plus transparent statistical summaries. Public channel lookup remains available without connecting an account.

## Seven implementation stages
1. **Identity and tenant isolation** — registration/login, current-user identity, password hashing, protected APIs, and user-scoped data access. Existing auth endpoints are the starting point; audit and strengthen before production.
2. **Consent-based account linking** — provider OAuth authorization-code flow, state validation, minimal scopes, encrypted server-side refresh tokens, disconnect/revoke, and connection ownership.
3. **Analytics persistence** — implemented for YouTube with user-scoped OAuth connections, sync runs, daily metrics, and period-specific video metrics. Production migrations are still required.
4. **Provider ingestion and history** — implemented as manual owner-authorized YouTube Analytics sync with 365-day bounded windows, daily views/subscriber metrics, top-video reports, idempotent upserts, token refresh, sync-run history, Pacific Time metadata, and explicit data-gap reporting. Scheduled jobs and automated multi-year backfill remain planned.
5. **Statistics engine** — implemented with Average, Median, sample Standard Deviation/Variance, Quartiles, IQR, Coefficient of Variation, Trimmed Average, Tukey outliers, and Public Engagement Rate. Owner video sample statistics are exposed through the analytics API and UI.
6. **Analytics UI** — implemented for YouTube owner reports with channel/date selectors, manual sync, daily views and net-subscriber charts, monthly gained/lost/net summaries, sample statistics, and top videos for the selected period. Additional platform dashboards remain planned.
7. **Insights and launch controls** — partially implemented: explicitly requested Gemini narratives are grounded in stored report facts, persisted, and limited to three generations per user per 24 hours. Loading the dashboard never triggers an AI call. Full API rate limiting, sync locks, audit coverage, retention/deletion workflows, OAuth verification, and production deployment checks remain.

## Data model principles
- Every tenant-owned row has a non-null user_id; queries always scope by the authenticated user.
- A platform connection is unique by user, platform, and external account ID.
- Daily metrics are unique by connection, date, metric key, and dimensions hash to make sync idempotent.
- Keep public observations separate from owner-authorized analytics.
- Store source_observed_at, synced_at, period_start, period_end, and provider metadata.
- Use UTC internally; preserve provider reporting timezone metadata when aggregating.
- Use Alembic migrations; do not rely on create_all for production schema evolution. SQLite is suitable for local development; evaluate PostgreSQL for hosted multi-user workloads.

## YouTube semantics
- Public mode: Data API v3 API key, public channel/video fields only.
- Owner mode: OAuth consent, then YouTube Analytics API reports. Request minimum read-only scope; no default monetization scope.
- Growth charts start at the earliest provider-returned observation, not automatically at channel creation. Channel creation may appear as a separate reference marker.
- Monthly net subscriber change = subscribers gained minus subscribers lost. Monthly views = sum of daily views returned for the period.
- “Most viewed” must identify its period (public all-time snapshot vs selected-period owner report).
- Lifetime views per day is an average, not a daily historical time series.
- Separate Shorts and long-form comparisons where reliable classification exists.

## Current delivery boundary
The current feature branches include account registration/login UI, protected dashboard routing, owner-consented YouTube OAuth linking with state, PKCE and encrypted credentials, manual Analytics API ingestion, persistent daily/video history, growth charts, top-video ranking, statistical summaries, and explicitly requested Gemini insights. OAuth and live report ingestion are not live-tested until Google Cloud credentials and a matching redirect URI are configured. Scheduled jobs, automatic multi-year backfill, additional social providers, and full production controls remain future work. The app currently creates tables through SQLAlchemy `create_all`; production migrations and secure HttpOnly sessions are still required. No secret or token is committed.
