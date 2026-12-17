# Phase 1 — cleanup (17 Dec 2026)

Goal: a repo that builds, a green CI, and no screen that shows untagged fake data.
No new product features.

## Before

- `npm run build` **failed**: `Type error: Cannot find name 'dir'` in
  `src/app/(dashboard)/analytics/page.tsx`. 16 TypeScript errors in total.
- `/analytics` threw at render: the component used `dir` and `language` without ever calling
  `useLanguage()`. That was the 500.
- Tailwind was never loaded: `@import "tailwindcss"` lived in `src/app/globals.css`, which no
  file imported, while `layout.tsx` imported `src/styles/globals.css` (hand-written utilities,
  no Tailwind) and `src/styles/design.css` (a light gradient that fought the dark theme).
- `apiRequest` swallowed every failure and returned mock data from
  `handleMockEndpoints()` — including a fake user, fake connections, random posts and a fake
  career analysis.
- KPIs were literals: `148.2K`, `9.45%`, `4,820`, `86%`, with invented `+18.4%` deltas.
- `POST /social/connect/{platform}` wrote `access_token="mock-oauth-token-123456"` and then
  generated posts with `random.randint`.
- The Career section duplicated CareerOS and carried 12 of the 16 TS errors.

## After

| Item | Change |
| --- | --- |
| TypeScript | 0 errors. 4 real bugs fixed (the missing `useLanguage()` in analytics, plus typed API responses in assistant/content/integrations/settings). The other 12 disappeared with the Career section, archived on `archive/career-architect`. |
| Analytics 500 | Root cause fixed; the page now renders an empty state until computed data exists, and a real error card when the API fails. |
| Request layer | `apiRequest` throws a typed `ApiError` (network vs HTTP status). No fallback. |
| Demo path | `DEMO_MODE` + `/api/demo/{status,metrics,connections,insights}`, synthetic data prefixed `DEMO —`, permanent banner. Endpoints return 404 when the flag is off. |
| KPIs | Computed in `src/lib/metrics.ts` from stored records, with sample size `n`; `—` when there is nothing to compute. 13 unit tests. |
| Connect button | Non-YouTube platforms are disabled "coming soon" with the reason; YouTube shows "Not connected". Mock token + random generator deleted. |
| Career | Removed from the product branch; code preserved on `archive/career-architect` and tagged `pre-cleanup`. |
| Hygiene | `.env.example` (root + frontend), scripts `dev/build/start/typecheck/lint/test/format`, ESLint + Prettier, dead files deleted (`check.js`, `lighthouse-report.html`, empty `build-frontend.ps1`, duplicate `src/lib/translations.ts`, `src/styles/*`). |
| CI | `.github/workflows/ci.yml`: frontend install/typecheck/lint/test/build, backend compile+import, gitleaks. |
| Styling | Single CSS entry (`src/app/globals.css`) with Tailwind actually loaded, so the dark design renders as intended. |

## Verification

- `npm run typecheck` — clean.
- `npm run lint` — 0 errors, 6 warnings (`react-hooks/set-state-in-effect` on
  localStorage hydration and fetch-on-mount; documented in `eslint.config.mjs`).
- `npm test` — 13/13 passing.
- `npm run build` — succeeds; 10 routes + 4 demo route handlers.
- Screenshots with `DEMO_MODE=true` (banner, computed KPIs, demo table) and with
  `DEMO_MODE=false` and no backend (error card, `—` KPIs, empty states).

## Left for later phases

- Phase 3: `youtube.service`, quota guard, metric module expansion, real KPI wiring.
- Phase 4: the timeline screen and a real responsive pass (the mobile table still scrolls).
- Phase 5: AI insights panel on the overview screen (currently an explicit empty state).
- Phase 6: OAuth and the real Connect flow.
- Security follow-up: `settings` keeps AI provider keys in `localStorage`; move them behind the
  backend before any real user.
