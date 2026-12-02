# Architecture decisions

## 1. Modular monolith and one frontend

Both domains are small enough to share deployment and account provisioning. Django apps preserve domain boundaries without adding distributed transactions or separate authentication services. React exposes a personal portfolio and two application views. Each domain can be extracted into a separate repository later.

## 2. Same-origin sessions instead of browser-stored bearer tokens

The browser uses Django sessions in HttpOnly, SameSite cookies. Mutations require CSRF protection, including login. Login rotates the session, logout invalidates it, and sessions expire after one hour. Production cookies are Secure. This is a deliberate browser architecture; it is not a JWT example.

## 3. Explicit demo and live modes

The public static frontend defaults to in-memory fictional data. It does not silently fall back from failed API requests to a demo. Login explicitly switches to backend data. Browser-only state is cleared by a reload. Production data never enters the frontend build.

## 4. Durable inbox over immediate broker publishing

Webhook ingress commits an event in PostgreSQL before acknowledging it. A periodic scheduler dispatches due events. Broker downtime delays work but does not discard the durable accepted event. Database row locks plus terminal-state checks handle repeated task delivery. SQLite does not provide these row-lock guarantees.

## 5. Private evidence and immutable audit records

The API checks project ownership or assignment before serving files. Generated names avoid path collisions. History records have no write endpoint. Local volume storage makes the example reproducible; managed object storage is the production evolution.

## 6. Separate deployment paths

GitHub Pages hosts the portfolio and simulated demos. Docker runs the full stack. GHCR publishes reproducible images. Cloud infrastructure is intentionally not provisioned automatically: database, workers and storage have real costs and require an agreed budget.
