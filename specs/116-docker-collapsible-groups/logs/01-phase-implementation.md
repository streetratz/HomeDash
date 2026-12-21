# Phase 1: Implementation ✅

- Multi-host headers are now disclosure buttons with running and stopped
  counts. The collapsed state is stored per widget in localStorage.
- Single-host layout unchanged (the panel wrapper uses `display: contents`).
- `DockerWidget.test.tsx`: 7 passed (4 new).
- `dockerGroups.spec.ts`: passes at 390 px (light) and 1280 px (dark).
- Full unit and E2E suites, typecheck and lint: see the raw logs.
