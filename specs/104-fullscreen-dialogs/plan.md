# Implementation Plan: Fullscreen Views as Accessible Dialogs (#60)

**Spec**: [spec.md](./spec.md)

## Approach

1. `hooks/useModalDialog.ts`: extracted from the calendar's focus trap.
   Initial focus (`[data-autofocus]` or first control), Tab trap, Escape,
   focus restore, and `inert` on every other `<body>` child, reference-counted
   so stacked overlays share it. Keys from layers outside the dialog are
   ignored; `data-modal-keep` children stay live. `onClose` is held in a ref,
   so inline callbacks do not re-run the effect.
2. `FullScreenCalendar`: replace its inline trap with the hook.
3. `FullScreenSonos`: `role="dialog"`, `aria-modal`, labelled by its heading,
   Close autofocused; replaces the bare Escape listener.
4. `ScreensaverOverlay`: portalled to `<body>`, `role="dialog"` named
   "Screensaver", with a full-cover "Dismiss screensaver" button that is
   autofocused.
5. `ui/sonner.tsx`: the toaster is portalled to `<body>` in a
   `data-modal-keep` wrapper.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; no endpoint, data or auth change. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | No visual or motion change; focus and keyboard behaviour only. |
| Testing | Hook unit tests (trap, inert, restore, outside layer, stacking); Sonos and screensaver dialog tests; calendar month E2E opens with Enter, checks `#root` inert, Escape and focus restore in WebKit. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
