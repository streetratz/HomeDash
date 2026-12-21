# Implementation Plan: Media Widgets on Theme Tokens (#81 Part B)

**Spec**: [spec.md](./spec.md)

## Approach

1. Add `dark bg-card` to the Spotify, Sonos and Weather media roots. Inside
   that scope, tokens resolve to the dark palette in both themes, so dark
   mode is pixel-equivalent and light mode gets a deliberate media surface
   rather than a washed-out one.
2. `white/NN` → `foreground`/`muted-foreground`/`foreground/NN`;
   `border-white` → `border-border`; `text-black` → `text-background`;
   zinc/black scrims → `media/NN`; `zinc-800/95` → `popover/95`;
   `zinc-900` → `card`.
3. Non-media states stay unscoped and follow the active theme.
4. Sonos opener: a full-tile overlay `<button>` beneath the visual content
   (which ignores pointer events), with play/pause as a sibling typed button,
   so interactive elements are never nested.
5. Extend the source guard; add `SonosWidget.test.tsx`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Presentation only; no endpoint, auth or data change. |
| LAN boundary | Unchanged. |
| Data | No schema change. Upgrade gate passed. |
| UI | Light and dark screenshots with mocked data for 10 states; `design-taste` and `emil-design-eng` review recorded. |
| Accessibility | Sonos opener is now a keyboard-reachable named button (Enter and Space verified in Playwright). |
| Testing | Source guard extended; new opener unit test; full unit and E2E suites. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
