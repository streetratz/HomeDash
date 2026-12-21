# Implementation Plan: Docker Collapsible Host Groups (#27)

**Spec**: [spec.md](./spec.md)

## Approach

1. `DockerWidget.tsx`:
   - `useCollapsedHosts(widgetId)` keeps a set of collapsed connection IDs in
     localStorage. It guards against bad data and unavailable storage, and
     removes the key when the set is empty.
   - In multi-host mode the sticky header becomes a disclosure `<button>`
     (the Stocks pattern) with the counts inline. The body sits in a panel with
     `hidden={collapsed}`.
   - The separate summary bar now shows only for a single host, so multi-host
     counts aren't shown twice.
2. Tests: `DockerWidget.test.tsx` (unit) and `dockerGroups.spec.ts` (E2E with
   mocked `/api/docker/*`).

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Client-only UI state; nothing sent to the server. The stored value is parsed defensively and only strings are kept. |
| LAN boundary | Unchanged. |
| Data | No migration. Upgrade gate run against a `main` database. |
| UI | Reviewed in light and dark at 390 px and 1280 px; native button, inset focus ring, 44 px target, reduced-motion respected. |
| Testing | 4 new unit tests and 1 new E2E. Full suites. |
| Docs/SemVer | CHANGELOG `Added`; Main Version patch bump. |

**Result**: PASS.
