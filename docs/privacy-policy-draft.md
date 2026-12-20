# NextTake — YouTube API data access and privacy notice (draft)

> Publication gate: this is a product-policy draft, not a substitute for legal review. Before public release, replace the support-contact placeholder, publish this policy at a stable URL, link it from registration and all authenticated screens, and require user acceptance before enabling YouTube API features.

## Who operates NextTake
NextTake is a creator analytics product. Operator/legal entity: **[ADD LEGAL OPERATOR NAME AND ADDRESS BEFORE PUBLIC RELEASE]**. Privacy contact: **[ADD MONITORED SUPPORT/PRIVACY EMAIL BEFORE PUBLIC RELEASE]**.

## YouTube API Services notice
NextTake uses YouTube API Services, including YouTube Data API v3 and YouTube Analytics API. By using YouTube-connected features, users also agree to the [YouTube Terms of Service](https://www.youtube.com/t/terms). Review the [Google Privacy Policy](https://policies.google.com/privacy).

## Information accessed and collected
Depending on the feature and permissions granted, NextTake may access:
- Public channel/video metadata and public counters through the YouTube Data API.
- Owner-authorized channel reports, including daily views, subscribers gained/lost, and video-period metrics through YouTube Analytics API.
- Google OAuth identifiers, granted scopes, connection status, token expiry, and encrypted refresh/access credentials needed to maintain the connection.
- NextTake account details, session/security events, user-selected report ranges, and product usage needed to operate and protect the service.

NextTake does not request or store a user's YouTube password. OAuth tokens are encrypted server-side and are never returned to the browser.

## How information is used
Data is used only to:
- Display the channel reports and video information requested by the channel owner.
- Maintain the user's authorized connection and schedule owner-requested/consented report synchronization.
- Provide user-scoped analytics views, sync history, troubleshooting, and account security.
- Generate an optional AI insight only after the user explicitly requests it and only after the API project has accepted the required YouTube analytics/derived-metrics policy amendment. The AI provider receives a minimized set of report facts required for that request; OAuth credentials are never sent to the AI provider.

Authorized channel data is visible only to the authorizing user and people the user expressly authorizes. NextTake does not sell YouTube API data or use it for advertising profiling. It does not combine YouTube API data with another platform's data to create cross-platform scores.

## Storage, retention, deletion, and revocation
- OAuth credentials are encrypted at rest and access is restricted to backend services.
- Owner-authorized YouTube Analytics report data may be retained as needed for the user-authorized analytics service, but NextTake must verify at least every 30 days that the authorization remains active.
- Other authorized metadata (such as video titles, creator names, descriptions and thumbnails) must be refreshed or deleted within 30 calendar days. Non-authorized public API data may not be stored longer than 30 calendar days; public Data API responses are cached for 10 minutes in Redis.
- If authorization cannot be verified, associated stored data must be removed in accordance with YouTube policy. If a user requests deletion of stored data or deletes their account, NextTake must delete the associated data as soon as possible and within 7 calendar days.
- Disconnecting a channel removes the local OAuth credentials and channel-linked imported analytics; NextTake also attempts Google token revocation. If revocation cannot be confirmed, users can revoke access directly in [Google Account third-party access settings](https://security.google.com/settings/security/permissions).
- Users can request account/data deletion through **[ADD SUPPORT CONTACT]**. User-requested deletion must be completed as soon as possible and within 7 calendar days under the current YouTube API Services Developer Policies.
- Users may request access, correction, or deletion subject to applicable law.

## Sharing and service providers
NextTake may process information through infrastructure providers that host the application, database, cache, logs, and backups. If the user explicitly requests an AI insight, the minimized report facts are sent to the configured AI provider (Gemini). No YouTube OAuth token is shared with that provider. A final vendor/subprocessor list and data-location disclosure must be added before public launch.

## Cookies and device storage
NextTake uses secure session cookies and a CSRF cookie to authenticate requests and protect state-changing actions. The frontend may store a language preference in local browser storage. No advertising or cross-site tracking cookies are intended for the MVP. The final deployed cookie configuration and any analytics/monitoring SDKs must be reflected here before release.

## Security
NextTake uses HTTPS in production, HttpOnly/Secure session cookies, encrypted OAuth credentials, least-privilege read-only scopes, tenant-scoped authorization checks, rate limits, audit logging, and access-controlled backups. Security controls and incident contacts will be reviewed before public release.

## Changes and contact
We may update this notice when features or data practices change. Users will be prompted to re-accept it if a material change expands the types or purposes of YouTube API data processing. Questions or complaints: **[ADD MONITORED SUPPORT/PRIVACY EMAIL]**.

## Provider references
- [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies/)
- [Google Privacy Policy](https://policies.google.com/privacy)
- [Google Account permissions](https://security.google.com/settings/security/permissions)
