# WebhookLab

![WebhookLab](screenshots/webhooklab.png)

## Problem

External events can be duplicated, spoofed or processed while a provider is unavailable. An integration needs durable acceptance, bounded retries and an inspectable history.

## Implemented flow

Create an endpoint → sign a JSON event → persist it in a durable inbox → process asynchronously → inspect attempts and recovery.

The authenticated simulation endpoint creates a signed fictional shipment event and uses the same validation service as public ingress. The consumer simulates HTTP success/failure; **it does not make outbound HTTP requests**.

## Signature contract

Send these headers:

- `X-Timestamp`: Unix seconds, within five minutes of server time.
- `X-Event-Id`: stable provider identifier (at most 120 characters).
- `X-Signature`: lowercase hexadecimal HMAC-SHA256 of `timestamp + "." + raw_request_body`, using the endpoint secret.

The secret is shown only when creating an endpoint. It is deliberately excluded from list/retrieve responses. JSON must be an object with a string `type` and optional integer `simulate_failures` from 0 to 5. Body size is limited to 64 KB.

The unique database key is `(endpoint, external_id)`. A duplicate is acknowledged with HTTP 200 and `duplicate: true`; the original payload is preserved. A new event receives HTTP 202 after persistence.

## Reliability

Celery Beat finds due database rows every 30 seconds. This inbox design avoids losing accepted events when Redis is unavailable. Worker tasks lock the event row before updating it. Duplicate task execution sees the current state and does not add another successful attempt.

Failures use exponential backoff: 30, 60, 120 and 240 seconds, with five total attempts. A manual retry advances the due time without resetting the attempt budget. Terminal events cannot be retried. Submit a new event to start a fresh simulation.

This does not promise exactly-once delivery to a real external service. A future real connector needs timeouts, circuit breaking, outbound request restrictions and provider-side idempotency.

## API

| Method     | Route                                         | Purpose                                  |
| ---------- | --------------------------------------------- | ---------------------------------------- |
| GET / POST | /api/v1/webhooklab/endpoints/                 | Owner-scoped endpoint management         |
| POST       | /api/v1/webhooklab/ingress/{uuid}/            | Public, HMAC-authenticated event ingress |
| POST       | /api/v1/webhooklab/endpoints/{uuid}/simulate/ | Authenticated simulation                 |
| GET        | /api/v1/webhooklab/events/                    | Owner-scoped events and attempts         |
| POST       | /api/v1/webhooklab/events/{id}/retry/         | Bring the next retry forward             |

## Review this project

Choose a transient failure in the demo, inspect the initial 503 attempt and process the next attempt to observe recovery. Read [webhooklab/tests.py](../backend/webhooklab/tests.py) for tampering, replay, isolation and retry tests.
