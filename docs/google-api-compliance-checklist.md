# Google / YouTube API verification checklist

## Product and policy
- [ ] Public product name, logo, homepage, terms and privacy policy all say **NextTake**.
- [ ] Privacy policy is publicly accessible before API features are enabled and explicitly says NextTake uses YouTube API Services.
- [ ] Link Google's Privacy Policy and YouTube Terms of Service.
- [ ] Describe precisely what public and owner-authorized data is accessed, stored, used, and shared (including Gemini and hosting providers).
- [ ] Explain cookies/session storage, deletion, support contact, and how to revoke Google access at https://myaccount.google.com/permissions.
- [ ] Authorized data is visible only to the authorizing user or expressly approved agents.
- [ ] All YouTube data views display source attribution; historical values show their actual reporting period/timezone.
- [ ] Provide an easy in-product disconnect and data deletion flow.
- [ ] Revalidate owner authorization at least every 30 days and delete data if authorization remains unverifiable for 30 days.
- [ ] Complete user-requested data/account deletion as soon as possible and within 7 calendar days.

## Google Cloud setup
- [ ] Separate development/test and production Cloud projects.
- [ ] Enable YouTube Data API v3 and YouTube Analytics API.
- [ ] Configure OAuth consent screen and verified app branding.
- [ ] Verify domain ownership for homepage, privacy, terms, origins and redirect URI.
- [ ] Register exact production redirect URI; no localhost URI in production.
- [ ] Request only the minimum required read-only scopes.
- [ ] Add support and developer contact emails that are monitored.
- [ ] Submit scope verification when required; do not assume a private beta bypasses provider policies. Google review can take weeks; start the process well before the intended public launch.

## Derived metrics and storage amendment (required before enabling AI insights or custom analytics)
- [ ] Keep `YOUTUBE_DERIVED_METRICS_APPROVED=false` until the project owner has accepted the amendment and obtained any required use-case approval.
- [ ] In the Google support amendment flow, select the analytics/reporting use case (the current policy directs developers to Section 5: Use Cases, API Integration, and Feature Implementation → Analytics & Reporting).
- [ ] Record the accepted amendment/approval evidence and the exact approved derived metrics and storage scope.
- [ ] Only then enable the environment flag. Clearly label NextTake-derived metrics so they are not confused with YouTube-reported data.
- [ ] Verify authorization at least every 30 days for retained Analytics/statistical data.
- [ ] Refresh or delete other metadata within 30 days; complete user-requested data/account deletion within 7 calendar days.
- [ ] Display the most up-to-date API Data and accurately label historical date ranges and the provider timezone.
- [ ] Display YouTube Brand Features/attribution on every view that contains YouTube content or API data.

## Demonstration video
Prepare an unlisted YouTube video in English that shows:
1. The NextTake product identity and homepage.
2. A user initiating Google OAuth and the complete consent flow.
3. The exact app name and requested scopes on the consent screen.
4. The production app receiving the authorization.
5. The actual feature using each requested scope (channel connection, Analytics report sync, dashboard display).
6. Disconnect/revocation and deletion controls.
7. Any third-party data flow relevant to the requested scopes.

Keep the recording consistent with the current production UI and actual requested scopes. The review team may request further information; monitor project-owner and developer-contact inboxes.

## Quota and rollout
- [ ] Check live project quota allocation in Google Cloud Console.
- [ ] Track method-level request units and quota reset in Pacific Time.
- [ ] Keep a safety reserve and request an audit/extension before exceeding approved usage.
- [ ] Start with five known beta creators; add users gradually only after observing quota and sync behavior.
