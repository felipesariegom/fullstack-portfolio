# Verification record

Verified locally on 2026-12-02 (America/Santiago).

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

## Environment limits

- Local backend tests ran with SQLite. PostgreSQL tests and container image builds are configured in CI but have not run locally because Docker Desktop's engine was not running.
- The built-in preview browser was unavailable. Visual inspection used screenshots from the project's installed Playwright browser; automated interaction tests ran on desktop and mobile emulation.
- GitHub connection, remote CI execution and Pages deployment remain pending. A workflow file is not proof of a successful remote deployment.
- Azure resources have not been provisioned.

## Optional live smoke check

Start the seeded Django development backend on port 8000 and Vite on port 5173. Set `DEMO_PASSWORD` to the seed password in the shell, then run:

```sh
node scripts/live-smoke.mjs
```

On platforms other than Windows, set `TEST_PYTHON` to the active virtual environment's Python executable. The script creates fictional commitment/event records in the development database.
