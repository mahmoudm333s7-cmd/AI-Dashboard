# AI Dashboard — YouTube content coach

A bilingual (Arabic/English), RTL-first dashboard for creators. The current integration work focuses on read-only public YouTube channel and video data.

## Project status

| Phase | Scope | Status |
| --- | --- | --- |
| 0–1 | Repo audit, cleanup, explicit demo mode and CI | Done |
| 2 | Security baseline, CORS, provider error handling | Implemented on PR #2; awaiting review |
| 3 | YouTube Data API v3 public channel/video integration | Implementation in review |
| 4 | Statistical engine and analytics foundation | Implemented on this branch; review pending |
| 5 | OAuth account linking and encrypted token lifecycle | Planned |
| 6 | Historical analytics ingestion and growth dashboards | Planned |
| 7 | AI insights, privacy controls and production launch | Planned |

## What Phase 3 currently provides

- Public channel lookup by YouTube handle or channel ID.
- Channel title, description, thumbnail, country and public counters.
- Recent uploads through the channel's uploads playlist.
- Public video views, likes and comments where YouTube makes them available.
- Server-side API key only, strict input validation, bounded video page size, request timeouts and safe upstream error mapping.
- Short in-process cache to reduce repeated API quota consumption.
- A new dashboard page at `/youtube` with loading, error and empty states.

No OAuth is requested. Public Data API counters are not YouTube Studio analytics: the app does not label them as reach, impressions, retention, watch time or revenue. Missing counters remain `null`, not zero. No paid AI call is triggered by importing a channel.

## Configure YouTube API

1. Create/select a project in Google Cloud Console.
2. Enable **YouTube Data API v3**.
3. Create an API key and restrict it to YouTube Data API v3.
4. Copy `.env.example` to `backend/.env` and set:
   `YOUTUBE_API_KEY=your_key`
5. Keep the key in the backend environment only. Never add it to a `NEXT_PUBLIC_*` variable or commit it.
6. Restart the backend.

If the key is absent, the endpoint returns HTTP 503 with a configuration message. CI does not need a live key.

## API

- `GET /api/v1/youtube/channel?handle=@GoogleDevelopers`
- `GET /api/v1/youtube/channel?handle=UCK8sQmJBp8GCxrOtXWBpyEA`
- `GET /api/v1/youtube/videos?channel_id=UCK8sQmJBp8GCxrOtXWBpyEA&limit=10`

The video limit is constrained to 1–50. The service uses `channels.list`, `playlistItems.list`, and `videos.list`; it deliberately avoids `search.list` for channel upload retrieval.

## Local development

Requirements: Node.js 22+, Python 3.12+.

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
cp ../.env.example .env            # set SECRET_KEY and optionally YOUTUBE_API_KEY
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev                        # http://localhost:3000
```

Open `http://localhost:3000/youtube` to explore a public channel.

## Data freshness and quota

The service caches responses in process for 10 minutes by default (`YOUTUBE_CACHE_TTL_SECONDS`, clamped to 30–3600 seconds). This is a short operational cache, not a persistent analytics store. Review Google's current quota rules and developer policies before production use.

## Important remaining gaps

- The API key must be configured locally or in the deployment environment before live lookups work.
- The cache is process-local and is cleared on restart; distributed caching is a later hardening task.
- No historical backfill, scheduled refresh, OAuth, or private YouTube Analytics access is included.
- The frontend still needs a production responsive/accessibility pass and a full user authentication flow.
- The current branch adds a tested descriptive-statistics core; it is not yet wired into the dashboard.\n- OAuth, encrypted token storage, persistent historical ingestion, scheduled sync, and growth charts remain planned.

## Platform data policy and implementation plan\n\nThe platform is read-only: public data comes from documented provider APIs, while private analytics require explicit owner consent through official OAuth. An API key alone is not owner consent. See [the data access policy](docs/platform-data-access-policy.md) and [the seven-stage architecture plan](docs/social-analytics-architecture.md).\n\nThe statistics service is in `backend/app/services/statistics_service.py`. It reports Average, Median, sample Standard Deviation/Variance, quartiles, IQR, Coefficient of Variation, Trimmed Average, outliers, Public Engagement Rate, and a clearly labeled lifetime average per-day rate. It excludes missing values, preserves zero, and returns null when a metric cannot be calculated.\n\n## Official references

- [YouTube Data API overview](https://developers.google.com/youtube/data/getting-started)
- [Quota calculator](https://developers.google.com/youtube/data/determine_quota_cost)
- [Retrieve channel uploads](https://developers.google.com/youtube/data/guides/implementation/videos)
- [channels.list](https://developers.google.com/youtube/v3/docs/channels/list)
- [videos.list](https://developers.google.com/youtube/v3/docs/videos/list)
