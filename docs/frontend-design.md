# Glass dashboard design

The EkoTrack and WebhookLab dashboards use a shared glass theme with separate project accents. Design work followed Anthropic's `frontend-design` skill from `anthropics/skills`, installed locally for this revision.

## Design direction

- Base palette: deep water `#0d2132`, glass surface `#132b3c`, readable white `#edf5fa`, secondary text `#adbfcb`, environmental emerald `#6bdfba`, integration blue `#9acbff`.
- Typography: Segoe UI with system fallbacks, no external font requests. Headings establish hierarchy; labels remain at least 14px in the dashboards.
- Layout: a floating navigation rail frames a left-aligned workspace. One overview connects the product's purpose to its actual records. Metrics, projects/endpoints and the searchable register follow.

```text
Navigation | Project heading + primary action
           | State overview + interactive distribution
           | Metrics
           | Projects / endpoints
           | Filters + searchable register
```

The brief explicitly requested glass dashboard design. The distinguishing element is the state overview: environmental commitments in EkoTrack and event processing in WebhookLab. All chart segments come from current records, and clicking a legend item applies the corresponding filter and moves keyboard focus to the register. No invented trends or activity charts are used.

## Loading and motion

- React Suspense displays a skeleton while the dashboard application chunk loads. There is no artificial loading delay.
- API refreshes display a skeleton while requests are outstanding. A failed refresh restores existing records and presents the error; the user can retry.
- Background event polling preserves the current view without repeatedly showing a skeleton.
- A single entrance fade, dialog transitions, confirmation feedback and progress transitions explain changes. Reduced-motion preferences disable animations, shimmer and smooth scrolling.

## Responsive and accessible behavior

The navigation collapses on mobile, cards reflow, and tables and filter controls scroll within their containers. Dialogs trap focus, close with Escape and restore focus. Navigation and filter selection are exposed through ARIA. Status labels accompany colors. Theme tokens also reach portaled dialogs.

Playwright covers the original user flows, API loading/error/retry, interactive chart filters, reduced motion, dialog focus and viewport containment on desktop and mobile. Updated screenshots are in `docs/screenshots/`.

## Metrics workspace

The `#metrics` route reuses the same in-memory or authenticated API records as EkoTrack and WebhookLab. It loads as a separate chunk with a Suspense skeleton. Project filters affect commitments; endpoint and 7/30-day filters affect events. Calendar buckets use the viewer's local time, include today and exclude future or invalid timestamps. Processing rates describe the current status of events received in the selected period, not their processing date. No historical completion dates are inferred from commitment status.

Stacked project bars and daily event bars provide exact values through expandable tables. Empty datasets display zero counts and unavailable percentages. Browser-demo receipt dates are fictional examples distributed across a week; API receipt dates are used as stored.

The event journey displays reception, recorded attempts ordered by attempt number and the current state. **Reproducir recorrido** animates these existing steps without changing data or sending API requests. Reduced motion presents the complete journey immediately. **Previsualizar skeleton** is an explicitly labelled design preview, separate from actual network loading.

Guided scenarios are an instructional layer inside the metrics workspace. One path takes a failed webhook from receipt through HTTP 503 to a successful retry; the other takes an overdue commitment through active work to completion. Scenario records use reserved demo IDs, are removable, and are disabled for authenticated API sessions. CSV reports include the current scope, source, timezone and generation timestamp; every field is quoted and formula prefixes are neutralized for safe spreadsheet opening.

Visual regression baselines cover both dashboard sizes, the metrics skeleton and the desktop guided scenario. The mobile dashboard baselines remain the primary responsive checks; the auxiliary guided scenario capture is intentionally desktop only because its expanded instructional state is not a product viewport.
