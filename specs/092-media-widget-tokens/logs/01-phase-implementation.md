# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Colour mapping

| Widget | Mapping |
| --- | --- |
| Spotify | Media root `dark bg-card`; `white/NN` → `foreground`/`muted-foreground`; scrims → `from-media/80 to-media/95`; connected/status → `success`; browse panel, not-connected and error states unscoped (follow the theme). |
| Sonos (compact and expanded) | Media root `dark bg-card`; opener is a full-tile `<button>` named "Open Sonos controls for <room>"; play/pause is a sibling typed button named Play/Pause; buffering banner → `bg-media/40`; not-connected state unscoped. |
| Sonos full-screen (14 files in `components/sonos/`) | `zinc-800/95` → `popover/95`; `zinc-900` → `card`; `border-white` → `border-border`; `text-black` → `text-background`; amber/red/green → `warning`/`danger`/`success`; legacy `status-*` removed. |
| Weather | Media root `dark`; icons → `warning-fg`/`info-fg`/`foreground`; text → `foreground`; new decorative `from-media/50` text scrim; stats divider `border-foreground/10` (translucent over the sky). |

Exceptions, unchanged on purpose: `sonos-theme.ts` brand accents, the Slider
`media` variant, the colours in `weather-animations.css`, and decorative
icons at `foreground/NN` marked `aria-hidden`.

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 587 passed ([log](./01-tests-frontend.log)) |
| E2E | 47 passed, 1 skipped ([log](./01-tests-e2e.log)) |
| Typecheck + lint | clean ([log](./01-typecheck-lint.log)) |

New `SonosWidget.test.tsx`: the opener is a named `type="button"`, is
focusable, and expands on click; Pause does not open it. A temporary
Playwright check (deleted afterwards) confirmed Enter and Space open it.
