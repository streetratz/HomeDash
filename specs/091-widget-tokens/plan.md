# Implementation Plan: Status Widgets on Theme Tokens (#81 Part A)

**Spec**: [spec.md](./spec.md)

## Approach

1. State colours → `{success,warning,danger,info}-fg` for text, icons and
   dots; tinted notices → `bg-{status}/10 text-{status}-fg`.
2. `white/NN` and `black/NN` chrome → `foreground`, `muted-foreground`,
   `border-strong`, `accent`, `muted`.
3. Panels: add `--panel-*` variables to `:root` and `.dark` with today's
   values; delete the light-mode override rules and dead classes. The light
   Stocks header deliberately drops its indigo tint and now matches every
   other panel header.
4. Docker state label: `min-w-8 whitespace-nowrap` instead of fixed `w-8`.
5. Source-guard unit test for the six files.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Presentation only; no endpoint, auth or data change. |
| LAN boundary | Unchanged. |
| Data | No schema change. Upgrade gate passed. |
| UI | Light and dark screenshots with mocked data reviewed for every widget; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Source guard (18 cases, 11 failed before the change); full unit and E2E suites. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
