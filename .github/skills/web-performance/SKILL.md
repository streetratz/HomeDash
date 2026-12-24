---
name: web-performance
version: 1.0.0
description: Use when building, reviewing, or tuning a web app (frontend, API, or database) so it feels fast and doesn't lose users. Measure-first performance doctrine with a short always-on baseline (timeouts, parallel requests, pagination, debounce, lazy images, modern image formats, compression, caching headers, code splitting, skeletons, streaming AI output) plus measured-only fixes (Redis, job queues, indexes, N+1, virtualization, load balancing), each with the signal that justifies it. Use whenever a task mentions performance, "slow", page load, Core Web Vitals, LCP/INP/CLS, latency, Lighthouse, bundle size, or caching.
---

# Web performance

Make the app **feel** fast without over-engineering it. Rule of thumb: the baseline is
cheap and always worth it. Everything else must be justified by a measurement.

## Precedence

Repository instructions win (`AGENTS.md`, `.github/copilot-instructions.md`, a
constitution). If a repo forbids something below, skip it and say so. Examples: no
SSR (static delivery), vendored assets instead of a CDN or external scripts, a mandated
hosting or front-door setup. Don't add infrastructure (Redis, queues, extra instances) to
a repo without the user's explicit agreement.

## How to use this skill

1. **Measure first.** Before tuning, get numbers:
   - Frontend: Lighthouse or the browser Performance panel; Core Web Vitals
     (LCP < 2.5 s, INP < 200 ms, CLS < 0.1).
   - Backend: trace slow requests (OpenTelemetry, or the platform's APM such as
     App Insights) and find the slowest span, not the slowest guess.
   - Real users: a real-user monitoring (RUM) tool, if the app has one.
2. Apply the **baseline** wherever it's missing.
3. Apply a **measured-only** fix only when its signal is present. State the signal and
   the before/after number.
4. **Verify** on a slow device and network (Chrome DevTools: Slow 4G + 4x CPU slowdown).

## Baseline (apply by default)

Network and API
- Set a **timeout** on every external call (HTTP, DB, AI). No unbounded waits; fail with
  a clear error.
- Run **independent requests in parallel** (`Promise.all`, `Task.WhenAll`), not one after
  another.
- **Prevent duplicate calls**: dedupe in-flight identical requests (a query cache such as
  TanStack Query or SWR, or an in-flight map) and disable submit while pending.
- **Debounce** search and autocomplete input (about 250–300 ms) and cancel stale requests
  (`AbortController`).
- **Paginate** list endpoints (prefer cursor or keyset pagination over large offsets).
- **Select only the columns you need**; no `SELECT *` on hot paths.
- Use **connection pooling** for the database (most drivers do this by default; don't
  open a connection per request).

Frontend
- **Skeleton screens** for content that loads, sized like the final content (no layout
  shift).
- **Stream AI responses** token by token instead of waiting for the full answer.
- **Split JavaScript by route/page** (dynamic `import()` / `React.lazy`).
- **Lazy-load images below the fold** (`loading="lazy"`); never lazy-load the LCP/hero
  image.
- Serve images as **WebP or AVIF**, with explicit `width`/`height`.
- **Fonts**: self-host, limit to the weights actually used, `font-display: swap`.
- **Third-party scripts** (if the repo allows them): load `async`/`defer` or after page
  load.
- **Remove unused dependencies** and check bundle size when adding one.

Delivery
- **Compression**: Brotli (fall back to gzip) for text assets and API responses.
- **Browser caching**: content-hashed static files get
  `Cache-Control: public, max-age=31536000, immutable`; HTML gets `no-cache`.
- **CDN or front door** for static files, if the repo's hosting allows it.
- Prefer **static or build-time rendering** for content that doesn't change per
  request, if the repo allows it.

## Measured-only (apply when the signal is present)

| Fix | Apply when |
|---|---|
| Fix **N+1 queries** (join, batch, or `IN (...)`) | A trace or query log shows one query per item in a loop. |
| **Database index** for a common query | The query plan shows a scan on a hot query; add the index for its filter/sort columns. |
| **Cache with Redis** (or an in-process cache) | The same data is read often, changes rarely, and is measurably slow; use Redis only for multiple instances. Define TTL and invalidation. |
| **Background job queue** | A request does slow work the user doesn't need to wait for (emails, reports, exports, long AI jobs) and it pushes the response time out. |
| **Virtualize a long list** | Hundreds of rows or more render at once, or scrolling is janky in the profiler. |
| **Load balance across instances** | One instance is CPU/memory bound under real load, or you need zero-downtime availability. |
| **Co-locate servers with the database** | The traces show cross-region round trips dominate request time. |

## Out of scope (don't do by default)

- **Optimistic UI updates** (updating the UI before the server responds). Only when the
  user asks, and then with rollback and an error message on failure.
- **Blanket memoization** (`useMemo`/`useCallback`/`React.memo` everywhere). Only for a
  re-render the React Profiler shows is costly.
- Adding infrastructure (Redis, queues, CDNs, extra instances) without a measured need
  and the user's agreement.

## Review checklist

- [ ] Numbers before and after for every non-baseline change.
- [ ] Every external call has a timeout.
- [ ] No sequential awaits for independent work.
- [ ] Lists are paginated; queries select only needed columns.
- [ ] No duplicate requests on mount or double-submit.
- [ ] LCP image is not lazy-loaded; images have dimensions; no layout shift from skeletons.
- [ ] Static assets compressed and cached with content hashes.
- [ ] Checked on Slow 4G + 4x CPU slowdown.
- [ ] Nothing here contradicts the repo's own instructions.
