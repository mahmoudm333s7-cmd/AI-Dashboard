# Phase 3 — YouTube public-data integration

## Goal

Connect a public YouTube channel to the dashboard using the YouTube Data API v3. This phase is read-only: it must not ask for a Google sign-in, access private creator analytics, or perform channel mutations.

## Scope for the first vertical slice

1. Accept a channel handle (for example, `@GoogleDevelopers`) or a channel ID.
2. Resolve the channel with `channels.list`, requesting only `snippet,statistics,contentDetails`.
3. Read the channel's uploads playlist ID from `contentDetails.relatedPlaylists.uploads`.
4. Read a bounded page of uploads with `playlistItems.list`.
5. Hydrate those video IDs with `videos.list`, requesting `snippet,statistics,contentDetails`.
6. Normalize the provider response into app-owned Pydantic models before returning it to the frontend.
7. Expose a clear unavailable state when `YOUTUBE_API_KEY` is not configured; never fabricate channel or video records.

## API design

Proposed backend routes (final names should follow the existing router conventions):

- `GET /api/v1/youtube/channel?handle=...` — public channel profile and public counters.
- `GET /api/v1/youtube/videos?channel_id=...&limit=...` — recent public uploads and public video counters.
- `GET /api/v1/youtube/health` — configuration/provider readiness only; never return the API key.

The provider client belongs on the backend. The API key must remain server-side and must never use a `NEXT_PUBLIC_*` variable. Validate handles, channel IDs, and limits; set HTTP timeouts; map upstream quota, authentication, not-found, and transient failures to safe application errors without leaking provider response bodies or secrets.

## Quota and cost controls

- Prefer `channels.list`, `playlistItems.list`, and `videos.list` for the initial channel-to-uploads flow.
- Do not use `search.list` for ordinary channel imports; it has a separate, comparatively restrictive daily quota bucket.
- Request only the resource parts and fields used by the UI.
- Cap the number of videos fetched per request (initial default: 10; hard maximum: 50).
- Cache normalized public responses with a short configurable TTL and avoid refetching on every dashboard render.
- Do not add background polling or automatic refresh until explicit limits and cache invalidation are designed.
- Do not make paid AI calls as part of channel import or data refresh.

Google's published quota allocation and method costs can change. Check the live quota page before enabling production traffic.

## Data semantics

Public Data API statistics are not YouTube Studio analytics. In particular, do not label public view/like/comment counts as impressions, reach, watch time, retention, revenue, or subscriber-only analytics. Some public counters may be hidden or unavailable; represent missing values as `null`, not zero.

The dashboard must display the source and retrieval time, and distinguish unavailable metrics from actual zero values.

## Security and privacy

- Keep `YOUTUBE_API_KEY` in backend environment configuration only.
- Never log API keys or full credential-bearing request URLs.
- Do not store Google passwords or request them.
- Public channel lookup uses an API key. OAuth 2.0 is a later, separate phase if private owner analytics are ever required.
- Document data retention and YouTube API Services compliance before launch.

## Acceptance criteria

- A valid public handle or channel ID returns normalized channel data.
- A channel with no public uploads returns an empty list, not demo content.
- Missing API key returns a clear service-unavailable response.
- Invalid identifiers and limits are rejected before making provider calls.
- Provider quota exhaustion, timeout, and not-found responses are mapped to stable API errors.
- Tests cover normalization, missing fields, empty uploads, request validation, timeout, and quota errors using mocked HTTP responses.
- Frontend labels public counters accurately and displays loading, empty, and error states.
- CI passes; no live API key is required in CI.

## Official references

- [YouTube Data API overview and quota model](https://developers.google.com/youtube/data/getting-started)
- [Quota cost calculator](https://developers.google.com/youtube/data/determine_quota_cost)
- [channels.list](https://developers.google.com/youtube/data/reference/rest/v3/channels/list)
- [videos.list](https://developers.google.com/youtube/data/reference/rest/v3/videos/list)
- [OAuth 2.0 vs API keys](https://developers.google.com/youtube/data/guides/authentication)
