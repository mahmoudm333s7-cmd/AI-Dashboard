# NextTake MVP launch plan

## Phase 0 — five-creator validation (first, before completing the ten steps)
Recruit five YouTube creators and observe them using the current build before polishing secondary features. The first sessions should answer whether they understand the product, can connect a channel, find the first useful raw metric, understand the date range/timezone, and can run the first sync.

Use `docs/beta-validation.md`. Do not coach participants through the interface unless they are blocked; record where they get confused. The repository cannot recruit or contact participants. The operator must invite them and obtain consent.

**Exit criteria:** 5 observed sessions; 4/5 independently understand Overview and complete first sync; zero data leakage, fabricated metrics, or unexplained report-date mismatches. Fix all P0/P1 findings before widening the beta.

## The ten implementation steps

1. **Overview correctness.** Use owner-authorized YouTube Analytics daily reports, not the legacy `posts_metrics` table. Show a useful connected-channel state and a clear first-sync CTA. Do not fabricate values.
2. **Timezone, freshness, and attribution.** Preserve YouTube's provider-defined Pacific Time report dates (UTC-7 or UTC-8 depending on daylight saving time); calculate report-date defaults using the IANA `America/Los_Angeles` zone, and localize event timestamps to the viewer's device. Account for the documented 48–72-hour analytics processing latency and show the latest complete report date rather than implying real-time data. Label the source, date range, latest available report date, and last sync. Follow YouTube Brand Features.
3. **Quota and abuse protection.** Shared Redis cache; project-wide YouTube Data API unit budget; per-user lookup limits; per-user manual sync limits; Gemini `gemini-3.5-flash-lite` app caps (1/minute, 2/user/day, 20/project/day, Pacific reset). Confirm the actual project's live Google AI Studio limits; alert on usage and fail safely.
4. **Google OAuth and API compliance.** Production OAuth client, exact callback, narrow read-only scopes, consent screen, domain verification, API enablement, scope verification where required, and unlisted English demo video for review. Start review early; it may take weeks.
5. **Derived metrics approval.** Keep `YOUTUBE_DERIVED_METRICS_APPROVED=false` until the project owner accepts the applicable YouTube analytics/derived-metrics amendment and receives any required use-case approval. Until then, display raw API values only; custom aggregates/statistics and AI insights based on YouTube data stay disabled.
6. **Privacy, Terms, and consent.** Complete legal operator/contact details, publish reviewed policies, require and persist versioned acceptance, explain Google/YouTube data and Gemini processing, provide disconnect/deletion support, and meet 7-day user-requested deletion.
7. **Production infrastructure.** Provision the domain/VPS or selected host, HTTPS, PostgreSQL, Redis, FastAPI, Next.js, Celery worker, exactly one Beat scheduler, secret management, health checks and monitoring. Docker Compose template is included; it does not provision hosting.
8. **Security and real-channel E2E.** Test signup, policy acceptance, OAuth, real reports, sync, AI only if approved, session expiry, revocation, tenant isolation, rate limits, provider errors, mobile, and disconnect.
9. **Backup and restore drill.** Enable encrypted backups/PITR, back up the OAuth encryption key separately, restore into an isolated database, compare row counts and smoke-test before calling backups verified.
10. **Private beta launch.** Resolve all P0/P1 findings from the five creators, confirm Google review status and policy gates, then invite a small cohort. Monitor sync freshness, quota, errors, queue depth and support feedback before public launch.

## Release gates
- Overview is useful immediately after connection and clearly guides first sync if no report exists.
- No fake/demo values in production; raw YouTube metrics are not silently summed or transformed.
- YouTube report dates remain Pacific Time and are visibly labeled.
- Owner-authorized data is visible only to the authorizing user or expressly authorized agents.
- Authorization is revalidated at least every 30 days; stale data is purged after authorization remains unverifiable for 30 days.
- User-requested data/account deletion completes within 7 calendar days.
- Derived metrics and YouTube-data AI insights remain disabled until the required policy amendment/approval is confirmed.
- Restore drill passed.
- Five creator sessions reviewed and P0/P1 findings resolved.
- No unresolved P0 security, privacy, data correctness, or availability issue.

## Explicitly deferred
Instagram/TikTok, publishing, competitor tracking, predictive metrics, subscription billing, automation workflows and broad content generation.
