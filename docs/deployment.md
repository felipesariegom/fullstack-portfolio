# Deployment

## Static demo: GitHub Pages

1. Push the repository to the intended GitHub account.
2. Set Settings → Pages → Build and deployment → Source to GitHub Actions.
3. Merge the verified changes into `main`.
4. The CI workflow waits for backend, frontend and container checks before deploying the static artifact.
5. Use the actual deployment URL returned by Actions. Hash routes work without server rewrite rules.

Only demo data runs here. **GitHub Pages does not run Django, PostgreSQL or Celery.**

## Full stack: local Docker

Copy `.env.example` to `.env`, set passwords, then run `docker compose up --build -d`. The migration service runs before API and workers start. Data and evidence use named volumes. The web/API ports bind to loopback.

## Production / Azure design

A possible deployment is Azure Container Apps for the web/API and workers, managed PostgreSQL, Redis and Azure Blob Storage. This repository does not provision those resources.

Before production:

- Set `DEBUG=0`, a random `SECRET_KEY`, exact `ALLOWED_HOSTS` and HTTPS `CSRF_TRUSTED_ORIGINS`.
- Terminate TLS at a trusted proxy. Enable `TRUST_PROXY=1` only if it overwrites `X-Forwarded-Proto`. The supplied Nginx configuration is for local HTTP.
- Keep HTTPS redirect and secure cookies enabled.
- Run migrations as a release job before starting new application replicas.
- Configure private persistent evidence storage (the local volume is not suitable for independently scheduled replicas).
- Replace console email with SMTP when actual delivery is required.
- Provision users privately; there is no anonymous registration.
- Store endpoint signing keys in encrypted managed storage for a production security model.
- Configure shared throttling/cache and ingress-level rate limiting when scaling the API.
- Run a single Beat scheduler and multiple workers against PostgreSQL.
- Add backups, health probes, logging retention and a tested recovery procedure.
- Run `python manage.py check --deploy` with actual production settings.

Use GitHub Actions OIDC for cloud authentication rather than a long-lived cloud password. Resource names, subscription, region and budget must be selected before deployment.

## Rollback

Container image tags use the commit SHA. Revert to a known working image pair after assessing migration compatibility. Do not blindly reverse data migrations. Restore evidence/database backups together when required.

For the static frontend, revert the source commit and let the normal CI/CD workflow publish the rebuilt version.

## Verification status

See [verification.md](verification.md) for checks actually executed in the development environment. Workflow configuration is not evidence of a successful remote pipeline.
