# Implementation Plan: Status and Control Labels, Names and States (#62)

**Spec**: [spec.md](./spec.md)

## Approach

1. `SystemStatusWidget`: replace the colour dot with `StatusLabel`, which
   renders an icon (`CircleCheck`, `CircleX`, `CircleHelp`) and text in the
   `success-fg`, `danger-fg` and `muted-foreground` tokens.
2. `SpotifyWidget`: add `aria-label`s to the icon buttons, and `aria-busy`
   while play, pause or refresh is pending. Add `aria-expanded` to the device
   picker, `aria-current` to the active device, and `aria-pressed` to the
   browse tabs.
3. `StocksWidget`: add `aria-expanded` and `aria-controls` (from `useId`) to
   the group headers; the chevrons become decorative.
4. `TodoAddInput`: make it a form with a submit button, a labelled input and
   a `focus-within` ring. `TodoWidget` passes the list name, and a
   list-specific placeholder when several local lists share the flat view.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; no endpoint, data or auth change. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Status text and the Todo row change visibly; reviewed in light and dark. |
| Testing | New `StatusControlLabels.test.tsx` (status text, Stocks expanded state, Todo form). Spotify control-name test. Smoke test updated to read the visible status text. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
