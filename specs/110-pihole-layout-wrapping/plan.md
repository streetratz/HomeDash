# Implementation Plan: Pi-hole Layout and Text Wrapping (#28)

**Spec**: [spec.md](./spec.md)

## Approach

1. `index.css`: make `.pihole-widget` an inline-size container. Drive
   panel direction from `data-layout` and `data-panels` with `@container`
   rules, and let side-by-side wrap at a 12 rem basis. Make stat panels
   containers too, so `.pihole-stats` goes to two columns when wide. No new
   dependency: plain CSS container queries, like `.stocks-widget`.
2. `PiholeWidget.tsx`: replace the `sm:` class switch with data attributes.
   `StatRow` gets a truncating label with a `title` and a no-wrap value.
   Fix the `formatNumber` rollover and add `B`.
3. Config hint and README describe the behaviour.
4. Playwright responsive check across five widths in light and dark.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; no endpoint, data or auth change. |
| LAN boundary | Unchanged. |
| Data | None; `statsLayout` values unchanged. Upgrade gate run against a `main` database. |
| UI | Layout only; reviewed in light and dark at five widths. |
| Testing | `piholeResponsive.spec.ts`: no overflow, no wrapped rows, `1.0M` rollover, stacked on phones and side by side on wide desktop tiles. Full unit and E2E suites. |
| Docs/SemVer | README Pi-hole section, config hint, CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
