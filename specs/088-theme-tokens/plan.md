# Implementation Plan: Semantic Theme Tokens and Focus Ring

**Spec**: [spec.md](./spec.md)

## Approach

1. `index.css`:
   - Light page background becomes zinc-50 so white cards stand out.
   - Dark card and popover lightness is raised.
   - Add the status, `border-strong` and media tokens.
   - `--input` points at `--border-strong` (redeclared in `.dark` so the
     `var()` resolves to the dark value).
   - Add a base-layer `:focus-visible` outline.
2. `tailwind.config.ts`: map the new tokens and remove `widget`.
3. Remove the 1 px `focus-visible:ring-1` and `outline-none` utilities from
   the UI primitives and the inputs that copied them.
4. `Slider`: add a `variant` prop. The existing media sliders pass
   `variant="media"`.
5. `tests/unit/themeTokens.test.ts`: parse `:root` and `.dark` and check
   contrast: 4.5:1 for text, 3:1 for borders and the ring, and elevation
   order in dark.

Existing `--status-*` tokens remain; #81 migrates the widgets.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No change. |
| LAN boundary | Unchanged. |
| Data | No schema or migration change. |
| UI | Visible app-wide change; reviewed with `design-taste` and `emil-design-eng`. |
| Testing | Contrast unit test (71 cases); E2E suite. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
