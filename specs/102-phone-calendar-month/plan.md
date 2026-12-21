# Implementation Plan: Phone Calendar Month View (#88)

**Spec**: [spec.md](./spec.md)

## Approach

1. Header: navigation group `flex-1` with a centred, truncating title; Today
   group `order-last w-full` below `sm`, inline from `sm`; Close `sm:ml-auto`.
   "Browser Today (provider events)" shows "Browser Today" on phones and keeps
   its full accessible name through `aria-label` (the visible text is part of
   the name, WCAG 2.5.3).
2. Day cells: a decorative `DayDots` row (`sm:hidden`); chips and collection
   names become `hidden sm:*`.
3. Source badge: `text-muted-foreground` plus a coloured dot, instead of
   `style={{ color }}`. Dots get a faint inset ring so pale colours still
   have an edge.
4. Tests: unit test for dots and badge colour; mobile E2E for header
   alignment, overflow, dots and badge colour.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Presentation only; no API, auth or data change. E2E mocks are confined to the browser. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Light and dark screenshots at 360, 390 and 1280 px; `design-taste` and `emil-design-eng` review recorded. |
| Testing | New unit test and mobile E2E, both confirmed to fail without the change; existing collection calendar tests unchanged. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
