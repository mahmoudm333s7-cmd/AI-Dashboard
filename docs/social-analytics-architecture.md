# Social Analytics Platform — implementation plan

## Product definition
A multi-user, read-only social analytics SaaS. Users sign up, connect eligible accounts through official authorization, and view provider-sourced metrics plus transparent statistical summaries. Public channel lookup remains available without connecting an account.

## Seven implementation stages
1. **Identity and tenant isolation** — registration/login, current-user identity, password hashing, protected APIs, and user-scoped data access. Existing auth endpoints are the starting point; audit and strengthen before production.
2. **Consent-based account linking** — provider OAuth authorization-code flow, state validation, minimal scopes, encrypted server-side refresh tokens, disconnect/revoke, and connection ownership.
3. **Analytics persistence** — normalized social account, sync-run, daily metric, video/post metric, source/access-mode, and freshness records; migrations rather than runtime schema mutation.
4. **Provider ingestion and history** — public YouTube Data API ingestion plus owner-authorized YouTube Analytics reports; bounded backfill, pagination, quota-aware scheduling, retries, idempotency, and gap reporting.
5. **Statistics engine** — Average, Median, sample Standard Deviation/Variance, Quartiles, IQR, Coefficient of Variation, Trimmed Average, Tukey outliers, Public Engagement Rate, and lifetime average per-day rates. Disclose sample size and source.
6. **Analytics UI** — connected-account overview, selectable date ranges, monthly gained/lost/net subscribers and views, growth curves from the earliest date actually returned, top videos for a stated period, and Arabic/English RTL.
7. **Insights and launch controls** — optional AI explanations grounded only in stored provider data, opt-in usage, no automatic paid calls, audit/security review, rate limits, privacy/retention/deletion, OAuth verification, and production checks.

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
The current feature branches include the tested statistics core, account registration/login UI, protected dashboard routing, and owner-consented YouTube OAuth linking with state, PKCE, encrypted credentials, account listing, and disconnect. OAuth is not live-tested until Google Cloud credentials and a matching redirect URI are configured. Persistent analytics ingestion, scheduled jobs, growth dashboards, and AI insights remain future slices. The app currently creates tables through SQLAlchemy `create_all`; production migrations and secure HttpOnly sessions are still required. No secret or token is committed.
