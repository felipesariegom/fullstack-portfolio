# Felipe Sariego · Full Stack Portfolio

Two working applications and a personal portfolio, built around environmental operations and reliable API integrations.

**[Open portfolio](https://felipesariegom.github.io/fullstack-portfolio/)** · **[Try EkoTrack](https://felipesariegom.github.io/fullstack-portfolio/#ekotrack)** · **[Try WebhookLab](https://felipesariegom.github.io/fullstack-portfolio/#webhooklab)**

**React · TypeScript · Django REST Framework · PostgreSQL · Celery · Redis · Docker · GitHub Actions**

**[Explore metrics](https://felipesariegom.github.io/fullstack-portfolio/#metrics)**: project completion, event volume over 7 or 30 days, filters, accessible chart tables and recorded event journeys. Use **Previsualizar skeleton** to inspect the loading design, or **Reproducir recorrido** to animate an event's recorded attempts without sending requests.

The metrics workspace also includes guided recovery scenarios for a failed webhook and an overdue commitment, plus CSV downloads for the filtered summary, commitments and events. The scenarios are clearly labelled as fictitious and can be removed without affecting the other demo records.

| Project        | Problem                                                                                 | Explore                                                          |
| -------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **EkoTrack**   | Environmental commitments need clear ownership, deadlines, evidence and an audit trail. | [Case study](docs/ekotrack.md) · frontend route `/#ekotrack`     |
| **WebhookLab** | Integrations must handle invalid signatures, duplicate events and transient failures.   | [Case study](docs/webhooklab.md) · frontend route `/#webhooklab` |
| **Portfolio**  | Make implementation decisions and working examples easy to review.                      | frontend route `/`                                               |

The public frontend runs **explicitly labelled browser-only demos** with fictional data. Changes last until the page reloads. Choose **Conectar API** to use the real backend. The backend is not deployed by GitHub Pages.

![EkoTrack dashboard](docs/screenshots/ekotrack.png)

[Portfolio screenshot](docs/screenshots/portfolio.png) · [WebhookLab screenshot](docs/screenshots/webhooklab.png)

[Metrics dashboard](docs/screenshots/metrics.png) · [Metrics on mobile](docs/screenshots/metrics-mobile.png)

## Quick start: interactive demos

Requires Node.js 22.12+ and pnpm 11.25.0.

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm dev
```

Open http://127.0.0.1:5173. No account or external API key is needed for the demos.

## Run the complete stack

Requires Docker with Compose.

1. Copy `.env.example` to `.env` and set your local database and demo passwords (demo password: at least 12 characters).
2. Start the application:

```sh
docker compose up --build -d
docker compose exec api python manage.py seed_demo
```

Open http://localhost:8080 and choose **Conectar API**. Sign in as `felipe` (project owner) or `maria` (assigned contributor), using your `DEMO_PASSWORD`.

- API and interactive OpenAPI docs: http://localhost:8000/api/docs/
- API schema: [docs/openapi.yaml](docs/openapi.yaml)
- Database: PostgreSQL 16, internal network only.
- Worker: Celery + Redis. Beat dispatches due inbox events every 30 seconds.
- Reminder emails: console backend by default; no real email is sent.
- Evidence: private Docker volume, authenticated downloads.
- `seed_demo` is idempotent, preserves existing passwords, and refuses to run with `DEBUG=0`.

## Python development without Docker

```sh
python -m venv .venv
# Activate .venv for your shell
pip install -r backend/requirements.lock.txt
# Set DEBUG=1 and DEMO_PASSWORD in your shell
python backend/manage.py migrate
python backend/manage.py seed_demo
python backend/manage.py runserver 127.0.0.1:8000
```

Without `POSTGRES_HOST`, the backend uses SQLite for local development. Use PostgreSQL for concurrent workers. Start the frontend separately with `pnpm dev`; Vite proxies `/api` to Django. A Redis service and Celery worker/beat are required for automatic background processing. On Windows, run workers through Docker.

## Verification

```sh
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
# DEBUG=1
python backend/manage.py test core ekotrack webhooklab
python backend/manage.py makemigrations --check --dry-run
python backend/manage.py spectacular --file docs/openapi.yaml --validate --fail-on-warn
```

Tests cover cross-user isolation, restricted edits, protected evidence downloads, CSRF, signatures, duplicate delivery, retry backoff and exhaustion. Browser tests cover core flows on desktop and mobile. CI additionally runs the backend tests against PostgreSQL and builds both container images.

## CI/CD

[Validate and publish demos](.github/workflows/ci.yml) checks the backend, TypeScript, frontend logic, browser flows and container builds. On `main`, it publishes the verified static demos to **GitHub Pages** after all checks pass. Configure the repository's Pages source as **GitHub Actions** first.

[Publish container images](.github/workflows/release.yml) is an optional manual workflow publishing API and web images to GHCR, tagged with the full commit SHA. It does not provision or charge for cloud infrastructure.

See [deployment guide](docs/deployment.md) for production settings, Azure deployment design and rollback considerations.

## Architecture

```mermaid
flowchart LR
    Browser[React / TypeScript] --> Proxy[Nginx or Vite]
    Proxy --> API[Django REST API]
    API --> DB[(PostgreSQL)]
    API --> Files[Private evidence storage]
    Provider[Signed webhook sender] --> API
    Beat[Celery Beat] --> Redis[(Redis)]
    Redis --> Worker[Celery workers]
    Worker --> DB
    Worker --> Email[Console or SMTP]
```

This is a modular monorepo: the two domains have separate models, endpoints, services and tests while sharing authentication and deployment. [Architecture decisions](docs/architecture.md).

## Scope and limitations

- All project data and provider behavior are fictional. This is an independent portfolio implementation.
- WebhookLab is a **signed inbound event processor with a simulated provider**, not a generic outbound webhook relay.
- The default account model is a single organization with provisioned users. It is not a multi-tenant SaaS.
- SQLite is for local development/tests only; PostgreSQL row locks are required for concurrent processing.
- The example Compose configuration is for loopback development. Review production settings before exposing a backend.
- No claims of uptime, production traffic or performance measurements are made.

Created for [Felipe Sariego](https://github.com/felipesariegom).
