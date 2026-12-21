# Implementation Plan: Theme Guard-Rails (#85)

**Spec**: [spec.md](./spec.md)

## Approach

1. Add an ESLint `no-restricted-syntax` rule (error) for `frontend/src`,
   matching `Literal` and `TemplateElement` strings against one regex:
   colour utilities (`bg`, `text`, `border`, `ring`, `from`, `to`, …) followed
   by `white`, `black`, a palette shade, a retired `status-*` name or an
   arbitrary hex value. Tests, `sonos-theme.ts` and `ScreensaverOverlay.tsx`
   are excluded.
2. esquery regexes cannot contain `/`, and an invalid one silently matches
   nothing. A unit test loads the real rule from `eslint.config.mjs` and runs
   it through ESLint's `Linter` on positive and negative cases.
3. Migrate the remaining raw colours to tokens, and every `status-*` class to
   the tested status tokens; then delete the legacy variables.
4. Extend the token contrast test to the 20% tint used by pills.
5. Add `tests/e2e/themeContrast.spec.ts`: set the theme to System, emulate
   each colour scheme, attach full-page screenshots and walk every visible
   text node, comparing its colour with the nearest opaque background.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API, auth or data-path change. The E2E test restores the admin's theme preference. |
| LAN boundary | Unchanged. |
| Data | No schema or stored-data change; upgrade gate passed. |
| UI | Light and dark screenshots of the migrated config forms and key pages reviewed; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Lint-rule unit test (fails if the regex breaks), tint contrast cases, light/dark E2E contrast test (verified to report failures when the threshold is raised). |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
