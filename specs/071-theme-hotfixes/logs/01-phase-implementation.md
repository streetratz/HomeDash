# Phase 01 — Implementation (T001–T005)

**Status**: ✅ Complete

## Changes

| Task | Issue | Summary |
| --- | --- | --- |
| T001 | #77 | 51 `text-destructive` and 11 `hover:text-destructive` text uses moved to `text-status-danger`. Light `--status-danger` and `--destructive` set to red-600. |
| T002 | #77 | Spotify not-connected text uses `text-muted-foreground`. |
| T003 | #77 | Clock strip captions are `text-xs text-muted-foreground` (was 9–10px gray). |
| T004 | #78 | `useInitTheme` and the Settings page write the server theme to `localStorage`. |
| T005 | — | Live contrast scan in both themes. |

## Validation

| Check | Result | Log |
| --- | --- | --- |
| Frontend unit | 53 files, 224 tests passed (5 new theme-cache tests) | `01-frontend-unit.log` |
| Typecheck + lint | Clean, zero warnings | `01-typecheck-lint.log` |
| Contrast scan | 0 failing text nodes in light and in dark (1440×900, Spotify and Docker not-connected states, clock strip with offsets) | `after-light.png`, `after-dark.png` |

### Before and after

| Element | Before (audit) | After |
| --- | --- | --- |
| Spotify not-connected text, light | 1.0:1 (white on white) | Muted foreground, passes |
| Docker error text, dark | 1.99:1 | Status danger (red-400 range), passes |
| Docker error text, light | 3.76:1 | Red-600, ≈4.8:1 |
| Clock UTC offset, 9px | 2.06 light / 3.18 dark | 12px muted foreground, passes |

The "before" screenshots and measurements are in the theme audit (F-02,
F-03, F-04, F-12). The "after" screenshots are in this folder.

The backend is unchanged.
