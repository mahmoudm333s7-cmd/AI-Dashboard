# Platform data access and privacy policy

## Product rule
The platform is read-only. It may process only:
1. Data publicly available through a platform's documented interfaces.
2. Non-public account analytics explicitly authorized by the account owner or an authorized administrator through the platform's official consent flow.

We do not bypass access controls, scrape private pages, collect passwords or session cookies, impersonate owners, or infer permission from possession of a public API key.

## API keys are not owner consent
A YouTube Data API key identifies our Google Cloud project and enables quota-accounted access to public Data API resources. It does not prove that a channel owner authorized our app and does not unlock private YouTube Studio analytics.

For private channel analytics, the owner completes Google's OAuth 2.0 consent flow. The backend requests the narrow read-only scope needed for the feature, stores refresh credentials encrypted server-side, and never returns credentials to the browser. Users can disconnect and revoke access. Monetization scopes are excluded unless a separately consented feature requires them.

## Data minimization and user controls
- Collect only fields required for an enabled feature.
- Associate every connected account, metric, and sync job with the authenticated platform user.
- Enforce tenant ownership on every read, update, export, and delete operation.
- Record source, access mode (public or owner-authorized), observation time, and last successful sync.
- Show missing values as unavailable, not zero; disclose sample sizes, date ranges, and freshness.
- Respect provider quotas, API terms, retention requirements, and deletion/revocation requests.
- Never manufacture historical points. Show the earliest available provider observation and disclose gaps.

## YouTube access modes
### Public channel analysis
Use a server-side YouTube Data API v3 API key for public channel/video resources. Public counters are not private Studio analytics.

### Owner-authorized analytics
Use server-side OAuth 2.0 authorization-code flow. Request the minimum read-only YouTube Analytics scope needed. A successful OAuth grant is the authorization; an API key alone is not. Access is limited to the account/channel that granted consent and supported API reports.

## Production safeguards
OAuth tokens and PKCE verifiers are encrypted at rest with a server-only Fernet key; keep that key backed up securely and rotate it through a controlled re-encryption process. The OAuth callback consumes state once and validates PKCE. Disconnect deletes local credentials and all imported analytics linked to that connection through database cascades, then attempts provider revocation; the UI asks for confirmation and reports when Google revocation could not be confirmed. Before production, add managed database migrations, secure HttpOnly session cookies, HTTPS-only deployment, strict redirect URI allowlists, rate limits, sync locks, retries with backoff, audit events, tenant-isolation tests, and deletion workflows. Complete provider OAuth verification and policy review before public launch.


## AI processing
AI processing is separate from provider authorization. It is disabled unless a server-side Gemini key is configured and is triggered only by an explicit user action. The service sends a minimized set of stored aggregate metrics and video IDs, not OAuth tokens. Generated narratives are stored with the source facts and selected date range. The application enforces a maximum of three AI generations per user per 24 hours. AI-generated explanations are interpretive and must not be treated as verified causal findings; fields unsupported by the source report (such as posting time and hashtags) are forced to unavailable/empty.
