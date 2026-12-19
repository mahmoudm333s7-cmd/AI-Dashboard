# NextTake MVP launch plan

## Release strategy
Ship a **private beta** before public launch. The first release is intentionally YouTube-only: connect an owner-authorized channel, display real YouTube Analytics reports, explain freshness and gaps, and offer optional user-triggered AI interpretation. No cross-platform analytics or publishing automation in MVP.

## Phase 0 — five-creator product validation (do this before completing the remaining engineering checklist)
Recruit five creators who can authorize a YouTube channel. Test the current build with them before polishing secondary features. Do not ask them to judge only the visual design; observe whether they can connect, find the first useful number, understand the date range, run the first sync, and explain what the overview means.

**Exit criteria:** 5/5 complete OAuth or report a clearly classified blocker; at least 4/5 independently understand the Overview; every confusion point is recorded; no unresolved data-integrity or tenant-isolation bug. The actual sessions require the operator to invite creators and obtain consent; repository automation cannot recruit participants.

## P0 — launch blockers
1. Make Overview read from owner-authorized YouTube Analytics storage, not the legacy `posts_metrics` table.
2. Preserve YouTube's report-date semantics. The Analytics API defines daily periods as Pacific Time; do not relabel or shift provider report dates to Egypt time. Display the provider timezone next to report-date ranges and localize event timestamps to the viewer's device timezone.
3. Configure Production deployment, HTTPS, PostgreSQL, Redis, Celery worker and exactly one Celery Beat scheduler.
4. Configure Google OAuth and YouTube APIs with the production domain, exact callback, consent screen, narrow scopes and support contacts.
5. Apply environment validation, secure cookies, strict CORS, migrations, health checks and secret management.
6. Verify the user journey with real Google accounts and channel data; test tenant isolation, token expiry/revocation, provider errors and quota exhaustion.
7. Complete user-facing privacy/terms, explicit YouTube API notice, consent, data deletion and support contact.
8. Implement distributed cache and provider-budget controls; AI requests need per-user and project-wide controls.
9. Perform an actual backup restore into an isolated database and verify counts/critical queries before calling backups tested.
10. Confirm the first five creator sessions and fix all launch-blocking findings.

## P1 — beta quality
- Responsive/mobile pass, accessibility, error/empty/loading states.
- Observability: structured logs, error alerts, queue depth, sync age, quota counters.
- Data freshness badges and last successful sync.
- Email/support workflow and incident runbook.
- Update README and operator deployment docs.

## P2 — explicitly deferred
Instagram/TikTok, publishing, competitor tracking, predictive metrics, subscription billing, automation workflows and broad content generation.

## Release gates
- No fake/demo values in production.
- Overview is useful immediately after connection and clearly guides first sync if no report exists.
- Until the YouTube derived-metrics amendment is accepted, the product displays raw API values only; no custom aggregates, scores, net/cumulative metrics or AI interpretations of YouTube API data are enabled.
- Owner-authorized data is only visible to the authorizing user.
- OAuth review/verification status is understood and the chosen rollout is permitted.
- Restore drill has passed.
- Five creator sessions have been reviewed.
- No unresolved P0 security, privacy, data correctness, or availability issue.
