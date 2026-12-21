# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Colour mapping

| Widget | Mapping |
| --- | --- |
| Pi-hole | Active/disabled dot and text → `success-fg`/`danger-fg`; Enable/Disable ghost buttons with a 10% status tint on hover; `white/NN` chrome → `foreground`, `muted-foreground`, `border-strong`, `accent`; stale notice → `bg-warning/10 text-warning-fg`; icons: blocked → danger, queries → info, CPU and blocked % → warning, uptime → success, others → `muted-foreground`. |
| UniFi | `light-panel-card` → `widget-panel`; connected/VPN → success; download → info; upload/IDPS → warning; errors → danger; device icons → `muted-foreground`. |
| Stocks | Gain/loss → `success-fg`/`danger-fg`; portfolio total → `foreground`; skeletons → `bg-muted`; hover → `bg-accent/50`. |
| Docker | Running → success; paused/restarting/removing → warning; created → info; exited/dead → danger; start/stop icons → success/danger; state label no longer fixed at `w-8`. |
| Todo | Error → `danger-fg`; task count no longer dimmed. |
| Clock strip | Home clock → `bg-info/10 ring-info/40` with `info-fg` icon; day/night → `warning-fg`/`info-fg`; others → `bg-muted`; time → `foreground`. |

Config forms (Pi-hole, Docker, UniFi, Stocks, Docker connection picker):
dividers → `border-border`; results and errors → status tokens. Brand logo
hex colours and user-chosen list colours are unchanged.

`index.css`: per-theme `--panel-*` variables reproduce the previous panel
values; the light-mode overrides and dead classes are removed.

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 528 passed ([log](./01-tests-frontend.log)) |
| E2E | 47 passed, 1 skipped ([log](./01-tests-e2e.log)) |
| Typecheck + lint | clean ([log](./01-typecheck-lint.log)) |

`widgetContrast.test.ts` (18 cases) failed 11 cases on the old code.
