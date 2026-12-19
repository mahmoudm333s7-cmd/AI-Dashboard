# Platform data access and privacy policy

## Product rule
NextTake is a read-only YouTube creator analytics product. It may process only:
1. Data publicly available through documented YouTube API Services.
2. Non-public channel analytics explicitly authorized by the channel owner through Google's official OAuth consent flow.

NextTake does not bypass access controls, scrape private pages, collect YouTube passwords or session cookies, impersonate owners, or infer permission from possession of a public API key.

## YouTube API Services disclosure
NextTake uses YouTube API Services, including YouTube Data API v3 and YouTube Analytics API. Users must be shown and agree to the published Privacy Policy before accessing YouTube API features. The published policy must link the [YouTube Terms of Service](https://www.youtube.com/t/terms) and [Google Privacy Policy](https://policies.google.com/privacy), and be accessible from the app at all times.

The published policy must clearly describe all data accessed, collected, stored, used, and shared; the purposes for each use; cookie/device storage; retention; user deletion; support contact; and how to revoke Google access at https://myaccount.google.com/permissions. See [privacy-policy-draft.md](privacy-policy-draft.md). That draft is not publication-ready until legal operator and monitored contact placeholders are completed and reviewed.

## API keys are not owner consent
A YouTube Data API key identifies the Google Cloud project and enables quota-accounted access to public Data API resources. It does not prove that a channel owner authorized NextTake and does not unlock private YouTube Studio analytics.

For private channel analytics, the owner completes Google's OAuth 2.0 consent flow. The backend requests the narrow read-only scope needed for the feature, stores refresh credentials encrypted server-side, and never returns credentials to the browser.

## Data minimization and user controls
- Collect only fields required for an enabled feature.
- Associate every connected account, metric, and sync job with the authenticated platform user.
- Enforce tenant ownership on every read, update, export, and delete operation.
- Record source, access mode (public or owner-authorized), observation time, and last successful sync.
- Show missing values as unavailable, not zero; disclose sample sizes, date ranges, source timezone, and freshness.
- Respect provider quotas, API terms, retention requirements, and deletion/revocation requests.
- Never manufacture historical points. Show the earliest available provider observation and disclose gaps.
- Authorized channel data must be visible only to the authorizing user or agents expressly approved by that user.

## YouTube access modes
### Public channel analysis
Use a server-side YouTube Data API v3 API key for public channel/video resources. Public counters are not private Studio analytics.

### Owner-authorized analytics
Use server-side OAuth 2.0 authorization-code flow. Request the minimum read-only YouTube Analytics scope needed. A successful OAuth grant is the authorization; an API key alone is not. Access is limited to the account/channel that granted consent and supported API reports.

## Report timezone
YouTube Analytics API daily and monthly report periods are defined by YouTube as Pacific Time (UTC-7 or UTC-8 depending on daylight saving time). This is provider-defined source data, not a server default that can safely be changed to the viewer's timezone. NextTake must preserve the provider report date and timezone in storage and in date-range calculations. Display that report timezone clearly. Ordinary timestamps such as "last synced" should be localized to the viewer's device timezone. Do not shift daily report dates to Egypt time, because that would misrepresent YouTube's reporting periods.

## AI processing
AI processing is separate from provider authorization. It is optional, requires a server-side Gemini key, and is triggered only by an explicit user action. The service sends a minimized set of stored aggregate report facts required for the request; OAuth tokens are never sent to Gemini. AI output must be clearly labeled as interpretation and must not be represented as a YouTube metric or verified causal finding. The app applies per-user and project-wide request budgets; these are additional safeguards and must be configured below the actual provider quota.

## Storage, deletion, and revocation
- OAuth tokens and PKCE verifiers are encrypted at rest with a server-only Fernet key.
- Do not store API data indefinitely. Implement provider-required refresh/revalidation and deletion cycles before public launch.
- On disconnect, delete local OAuth credentials and associated imported analytics, then attempt provider revocation.
- Users can revoke access directly in [Google Account permissions](https://myaccount.google.com/permissions).
- Deletion requests must be handled promptly and within provider-required timelines; current YouTube policy guidance requires deletion within 30 days where authorization cannot be verified or a user requests deletion.
- Keep a monitored support/privacy contact in the published policy.

## Security
Use HTTPS, secure HttpOnly session cookies, strict CORS, least-privilege read-only scopes, encrypted credentials, tenant-scoped authorization checks, rate limits, audit logging, and access-controlled encrypted backups. Test restoration and encryption-key recovery before release.
