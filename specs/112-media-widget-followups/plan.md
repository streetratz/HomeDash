# Implementation Plan: Media Widget Follow-ups (#120)

**Spec**: [spec.md](./spec.md)

## Approach

1. Spotify compact: replace the clickable root with a full-tile overlay
   `<button>` (the Sonos opener pattern). Decorative layers get
   `pointer-events-none`; Play/Pause stays interactive above the overlay.
2. Art sizing: new `.media-art-box` (size container) and `.media-art`
   (`width: min(100cqw, 100cqh); aspect-ratio: 1`) in `index.css`, used by both
   widgets.
3. Unit tests for the opener; `mediaCompact.spec.ts` E2E for geometry and
   keyboard in light and dark.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No backend or API change. |
| LAN boundary | Unchanged. |
| Data | No migration. Upgrade gate run against a `main` database. |
| UI | Reviewed in light and dark; native button with a visible focus ring. |
| Testing | 2 new unit tests, 1 updated; new E2E that fails against the old code. Full suites. |
| Docs/SemVer | CHANGELOG `Fixed`; Main Version patch bump. |

**Result**: PASS.
