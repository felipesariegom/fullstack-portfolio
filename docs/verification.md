# Verification record

Verified locally and in [GitHub Actions](https://github.com/felipesariegom/fullstack-portfolio/actions/runs/46996689887) on 2026-12-02 (America/Santiago).

| Check                                    | Result                  |
| ---------------------------------------- | ----------------------- |
| Django domain/authentication tests       | 22 passed               |
| Frontend business logic                  | 3 passed                |
| Playwright desktop/mobile flows          | 8 passed                |
| Real frontend-to-API smoke flow          | Passed                  |
| TypeScript and production frontend build | Passed                  |
| OpenAPI generation and validation        | Passed without warnings |
| Migration consistency                    | No changes detected     |
| Python dependency consistency            | Passed                  |
| Docker Compose configuration             | Valid                   |

The live smoke flow covers session login, list/create/update, authenticated evidence upload/download, signed event simulation, task processing and logout. Task execution in this check uses Celery eager mode; it does not validate a live Redis broker.

## Published deployment

### Glass dashboard revision — 2026-12-03

- Applied Anthropic's `frontend-design` skill to EkoTrack and WebhookLab; see [design decisions](frontend-design.md).
- TypeScript, production build and 3 frontend unit tests passed locally.
- The 16 desktop/mobile browser scenarios cover the existing flows plus API skeleton/error/retry, chart filters, reduced motion, dialog focus and project navigation. All scenarios passed locally, with navigation rechecked after correcting its test selector.
- Reviewed updated desktop and mobile screenshots. The skeleton uses actual chunk/API loading; the public demo does not require a hosted backend.

- Portfolio and browser-only demos: https://felipesariegom.github.io/fullstack-portfolio/
- GitHub Actions successfully ran the backend suite against PostgreSQL, frontend checks and desktop/mobile browser flows, built both container images, and deployed GitHub Pages.
- The public demo uses fictional browser-local data. The Django API is available through the documented local stack; it is not hosted by GitHub Pages.

## Metrics workspace — 2026-12-03

- Added the shared `#metrics` workspace with project/endpoint/calendar filters, chart data tables, an explicit skeleton preview and recorded-event playback.
- Six frontend unit tests cover existing event logic plus metric aggregation, local calendar boundaries, future/invalid timestamps, empty datasets and immutable attempt ordering.
- The browser suite now contains 28 desktop/mobile scenarios. New checks cover chart filters and tables, loading preview, normal/reduced-motion playback, absence of requests during playback, empty API datasets and shared session updates.
- Inspected desktop/mobile metrics screenshots and regenerated dashboard documentation images.
- Added 9 committed visual baselines for EkoTrack, WebhookLab, Metrics and the metrics skeleton on desktop/mobile, plus the desktop guided scenario. The manual visual workflow stores candidate updates as artifacts for review.
- Added guided demo scenarios, safe CSV exports, 13 unit tests and new browser coverage for scenario transitions, cleanup, download scope and API-mode safeguards.

## Environment limits

- Local backend tests ran with SQLite. PostgreSQL tests and both container image builds subsequently passed in GitHub Actions. Docker Desktop's engine was not running locally.
- The built-in preview browser was unavailable. Visual inspection used screenshots from the project's installed Playwright browser; automated interaction tests ran on desktop and mobile emulation.
- Azure resources have not been provisioned.

## Optional live smoke check

Start the seeded Django development backend on port 8000 and Vite on port 5173. Set `DEMO_PASSWORD` to the seed password in the shell, then run:

```sh
node scripts/live-smoke.mjs
```

On platforms other than Windows, set `TEST_PYTHON` to the active virtual environment's Python executable. The script creates fictional commitment/event records in the development database.
