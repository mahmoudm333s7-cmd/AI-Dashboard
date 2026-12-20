# Platform data access and privacy policy

## Product rule
NextTake is a read-only YouTube creator analytics product. It may process only:
1. Data publicly available through documented YouTube API Services.
2. Non-public channel analytics explicitly authorized by the channel owner through Google's official OAuth consent flow.

NextTake does not bypass access controls, scrape private pages, collect YouTube passwords or session cookies, impersonate owners, or infer permission from possession of a public API key.

## YouTube API Services disclosure
NextTake uses YouTube API Services, including YouTube Data API v3 and YouTube Analytics API. Users must be shown and agree to the published Privacy Policy before accessing YouTube API features. The published policy must link the [YouTube Terms of Service](https://www.youtube.com/t/terms) and [Google Privacy Policy](https://policies.google.com/privacy), and be accessible from the app at all times.

The published policy must clearly describe all data accessed, collected, stored, used, and shared; the purposes for each use; cookie/device storage; retention; user deletion; support contact; and how to revoke Google access at https://security.google.com/settings/security/permissions. See [privacy-policy-draft.md](privacy-policy-draft.md). That draft is not publication-ready until legal operator and monitored contact placeholders are completed and reviewed.

## API keys are not owner consent
A YouTube Data API key identifies the Google Cloud project and enables quota-accounted access to public Data API resources. It does not prove that a channel owner authorized NextTake and does not unlock private YouTube Studio analytics.

For private channel analytics, the owner completes Google's OAuth 2.0 consent flow. The backend requests the narrow read-only scope needed for the feature, stores refresh credentials encrypted server-side, and never returns credentials to the browser.

## Data minimization and user controls
- Collect only fields required for an enabled feature.
- Associate every connected account, metric, and sync job with the authenticated platform user.
- Enforce tenant ownership on every read, update, export, and delete operation.
- Record source, access mode (public or owner-authorized), observation time, and last successful sync.
- Show missing values as unavailable, not zero; disclose sample sizes, date ranges, source timezone, and freshness.
- Respect provider quotas, API terms, retention requirements, and deletion/revocation requests. User-requested deletion must be completed as soon as possible and within 7 calendar days.
- Never manufacture historical points. Show the earliest available provider observation and disclose gaps.
- Authorized channel data must be visible only to the authorizing user or agents expressly approved by that user.

## YouTube access modes
### Public channel analysis
Use a server-side YouTube Data API v3 API key for public channel/video resources. Public counters are not private Studio analytics.

### Owner-authorized analytics
Use server-side OAuth 2.0 authorization-code flow. Request the minimum read-only YouTube Analytics scope needed. A successful OAuth grant is the authorization; an API key alone is not. Access is limited to the account/channel that granted consent and supported API reports.

## Report timezone
YouTube Analytics API daily and monthly report periods are defined by YouTube as Pacific Time (UTC-7 or UTC-8 depending on daylight saving time). This is provider-defined source data, not a server default that can safely be changed to the viewer's timezone. NextTake must preserve the provider report date and timezone in storage and in date-range calculations. Display that report timezone clearly. Ordinary timestamps such as "last synced" should be localized to the viewer's device timezone. Do not shift daily report dates to Egypt time, because that would misrepresent YouTube's reporting periods.

## Derived metrics and AI approval gate
YouTube's current Developer Policies generally prohibit creating new derived metrics from API Data unless the API project accepts the specific analytics/derived-metrics policy amendment and has the required use-case approval. The app therefore defaults `YOUTUBE_DERIVED_METRICS_APPROVED=false`: it shows raw daily metrics only and disables custom statistics, aggregates, net/cumulative calculations, and AI insights based on YouTube data. Do not set the flag to true until the project owner has completed the required YouTube policy amendment/approval process. If approved, clearly label derived metrics as NextTake calculations and keep them distinct from YouTube-reported metrics.

## Display and attribution
Display the most updated API Data available. Historical API Data may be shown only when accurately labeled with its date range and provider timezone. YouTube Analytics daily periods run from midnight to 11:59 p.m. Pacific Time (UTC-7 or UTC-8 according to daylight saving time); use `America/Los_Angeles`, not a fixed UTC offset or the viewer's timezone, when calculating report-date boundaries. Pages showing YouTube content, titles, thumbnails, channels, or videos must clearly identify YouTube as the source and follow the YouTube Brand Features/Branding Guidelines.

## AI processing
AI processing is separate from provider authorization. It is optional, requires a server-side Gemini key, and is triggered only by an explicit user action. The service may send the user's prompt/content to Gemini. YouTube report facts may be sent only after the API project has accepted the applicable analytics/derived-metrics amendment; only the minimum facts needed for the request are included. OAuth tokens are never sent to Gemini. AI output must be clearly labeled as interpretation and must not be represented as a YouTube metric or verified causal finding. The app applies per-user and project-wide request budgets; these are additional safeguards and must be configured below the actual provider quota.

## Storage, deletion, and revocation
- OAuth tokens and PKCE verifiers are encrypted at rest with a server-only Fernet key.
- Verify owner authorization at least every 30 days for stored YouTube Analytics/statistical data. Refresh or delete other authorized metadata within 30 calendar days; do not retain non-authorized public API data longer than 30 calendar days.
- On disconnect, delete local OAuth credentials and associated imported analytics, then attempt provider revocation.
- Users can revoke access directly in [Google Account permissions](https://security.google.com/settings/security/permissions).
- User-requested deletion of stored API data or account data must be completed as soon as possible and within 7 calendar days. If authorization cannot be verified at the required 30-day check, delete associated data in accordance with the Developer Policies.
- Keep a monitored support/privacy contact in the published policy.

## Security
Use HTTPS, secure HttpOnly session cookies, strict CORS, least-privilege read-only scopes, encrypted credentials, tenant-scoped authorization checks, rate limits, audit logging, and access-controlled encrypted backups. Test restoration and encryption-key recovery before release.
