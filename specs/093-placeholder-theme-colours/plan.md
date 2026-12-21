# Implementation Plan: Theme-Aware Placeholder Colours (#83)

**Spec**: [spec.md](./spec.md)

## Approach

1. Backend: `THEME_COLOR_TOKENS` and `ThemeColorSchema` in `validation.ts`,
   used by the placeholder create, update, layout and import schemas. The
   import `backgroundColor` changes from free text to `ThemeColorSchema`.
2. Frontend: `lib/themeColor.ts` (allow-list, parse, resolve) mirrors the
   backend list; a unit test checks parity and that every token exists in
   both themes.
3. `ColorPicker` gains an optional `themeTokens` row, and the trigger
   resolves tokens. The placeholder dialog offers border and background
   tokens, and its preview matches the real pill and header rendering.
4. `PlaceholderWidget` and the edit grid resolve border and background; legacy
   white adapts.
5. Remove the dead `background-color` from `.light-card-readability`. The
   inline style always won, and `bg-card` covers the default.
6. No data migration. The upgrade gate hashes every row, which proves
   nothing changed.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Input validation is tightened: the import background is no longer free text. Tokens come from a strict allow-list, and the renderer never emits unknown values. |
| LAN boundary | Unchanged. |
| Data | No schema change, no data rewrite; the upgrade gate passed with identical row hashes. Downgrade note recorded. |
| UI | Light and dark screenshots reviewed; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Positive and negative validation tests (unit and integration), resolver tests, picker tests, parity test. |
| Docs/SemVer | CHANGELOG `Changed` with a downgrade note; Main Version patch bump. |

**Result**: PASS.
