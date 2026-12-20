# Implementation Plan: Theme Hotfixes

**Spec**: [spec.md](./spec.md)

## Approach

1. **Danger text token**: reuse the existing semantic `--status-danger` text
   token (`text-status-danger`) instead of adding another. Darken its light
   value to red-600 (≈4.8:1 on white); dark stays red-400-range. Replace every
   `text-destructive` text use with `text-status-danger`. `bg-destructive`
   fills are unchanged; the light fill also moves to red-600 so white button
   text passes.
2. **Spotify**: not-connected text uses `text-muted-foreground`; the icon uses
   `text-status-success` and is `aria-hidden`.
3. **Clock strip**: 9–10px gray captions become `text-xs text-muted-foreground`.
4. **Theme write-through**: `useInitTheme` and the Settings page store the
   server theme in `localStorage`, which `public/theme-init.js` reads before
   paint. No inline script is added, so the CSP is unchanged.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only. No new endpoints. CSP unchanged (the pre-paint script stays an external file). |
| LAN boundary | No new outbound calls. |
| UI | Contrast fixes in both themes; verified by a live contrast scan. |
| Testing | Unit tests for fresh, matching and conflicting caches, including the pre-paint script. |
| Docs/SemVer | Visual fixes only. Patch. |

**Result**: PASS.
