# AI Dashboard — YouTube content coach

A dashboard for YouTube creators: analyze a channel, see what works and why, and get video
ideas grounded in the channel's own numbers. Arabic and English, RTL first.

This repository is mid-rewrite. **Phase 1 (cleanup) is done**; the product itself is built in
Phases 3–6 of the plan.

## Status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Repo audit | done |
| 1 | Cleanup: build, CI, no fake data, explicit demo mode | **done** (this branch) |
| 2 | Security baseline, CORS, provider error handling, CI hardening | in progress |
| 3 | YouTube public data (Data API v3) | not started |
| 4 | Main screen: timeline, KPIs, states | not started |
| 5 | AI layer: insights, ideas, chat | not started |
| 6 | OAuth + private analytics (optional for v1) | not started |
| 7 | Hardening and launch | not started |

## What is real today

- **Real:** authentication in the backend, the Gemini-backed content generation and chat endpoints (when configured),
  the Arabic/English switch, the task planner (browser storage), and every metric on the
  overview screen — all computed in `frontend/src/lib/metrics.ts` from stored records.
- **Explicitly demo:** `/api/demo/*` serves synthetic, `DEMO —` prefixed data and only when
  `DEMO_MODE=true`. A permanent banner is shown while it is on.
- **Not built yet:** connecting a platform. YouTube analysis arrives in Phase 3, OAuth in
  Phase 6. Non-YouTube platforms are disabled "coming soon" entries with no numbers.

There is no silent mock fallback anywhere: if the backend is unreachable the UI shows a real
error and empty states, never invented data.

## Quick start (under 10 minutes)

Requirements: Node.js 22+, Python 3.12+.

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env            # then set SECRET_KEY (see the comment inside)
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

### 2. Frontend

```bash
cd frontend
npm ci
cp .env.example .env.local         # defaults are fine for local work
npm run dev                        # http://localhost:3000
```

Open http://localhost:3000/dashboard.

### 3. Optional: demo mode

To see the screen filled with clearly labelled synthetic data (no backend needed):

```bash
# frontend/.env.local
DEMO_MODE=true
```

Restart `npm run dev`. Every demo record is prefixed `DEMO —` and the amber banner stays on.
Set `DEMO_MODE=false` (or delete the line) to return to real data only.

## Scripts (frontend)

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | production build (also type checks) |
| `npm start` | serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js config + Prettier) |
| `npm test` | unit tests (Vitest) |
| `npm run format` | Prettier write |

CI (`.github/workflows/ci.yml`) runs install, typecheck, lint, test and build for the frontend,
a compile + import check for the backend, and a gitleaks secret scan on every push and PR.

## Environment variables

`frontend/.env.local` (see `frontend/.env.example`):

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | FastAPI base URL, default `http://localhost:8000/api/v1` |
| `DEMO_MODE` | `true` serves `/api/demo/*`; anything else disables it |

`backend/.env` (see `.env.example`): `SECRET_KEY`, `DATABASE_URL`, `REDIS_URL`, AI provider
keys, `YOUTUBE_API_KEY` (Phase 3), `BACKEND_CORS_ORIGINS`.

## Repository layout

```
frontend/            Next.js 16 app (App Router, Tailwind v4)
  src/app/           routes: landing, dashboard, analytics, content, assistant, tasks, settings
  src/app/api/demo/  explicit demo endpoints
  src/lib/metrics.ts pure metric functions + unit tests
  src/lib/data.ts    the only place that chooses between live API and demo path
backend/             FastAPI + SQLAlchemy (auth, AI, social read-only)
docs/                phase notes and decisions
```

## Known gaps (deliberately left for later phases)

- No sign-in screen in the UI yet; the backend auth endpoints work, the frontend does not use them.
- `settings` saves AI provider keys in `localStorage`. That is a browser-side convenience, not
  secure storage: move it behind the backend before real users.
- The mobile table scrolls horizontally; the responsive pass is Phase 4.
- Career Architect moved to the `archive/career-architect` branch (it duplicates CareerOS).

## Decisions still open

1. Product name (plan appendix B) and domain.
2. Repository license: private, MIT, AGPL or source-available.
3. Hosting target for Phase 2 (Vercel Hobby is non-commercial only).
4. Monthly Gemini budget and alert threshold.

---

### بالعربي باختصار

المشروع في مرحلة التنضيف الأولى: البناء يعمل وCI أخضر، ولا توجد أي شاشة تعرض أرقامًا وهمية.
بيانات العرض التجريبي موجودة فقط عند تفعيل `DEMO_MODE=true` وتظهر معها لافتة واضحة.
خطوات التشغيل أعلاه تستغرق أقل من عشر دقائق: شغّل الباك اند بـ `uvicorn` والواجهة بـ `npm run dev`.
