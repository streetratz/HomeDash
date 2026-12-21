# Phase 02 — Final Gates (T009)

**Status**: ✅ Complete

| Gate | Result | Evidence |
| --- | --- | --- |
| code-review-standard | No significant findings | Review of the branch diff |
| design-taste / emil-design-eng | Not applicable: no UI changes | — |
| pre-pr-upgrade-gate (Podman) | Passed: migrations 36 → 36, 32 tables preserved, 0 FK violations | `02-upgrade-gate.log` |
| lint-gate (`pnpm lint`, Node 24) | Clean, zero warnings | `01-typecheck-lint.log` |

## Code-scanning alert disposition (#91)

| Alerts | Rule | Location | Disposition |
| --- | --- | --- | --- |
| 19, 20, 21, 23 | clear-text-logging | OAuth callbacks (Microsoft, Google, Spotify, Sonos) | Fixed: `errorSummary` |
| 42 | clear-text-logging | `authMiddleware` session lookup | Fixed: `errorSummary` |
| 43, 44 | clear-text-logging | calendar sync | Fixed: `errorSummary` |
| 28, 29 | clear-text-logging | scheduled backups | False positive: logs the file basename and size only |
| 24, 27 | clear-text-logging | restore, collections | False positive: logs an error code only |
| 5, 32, 33, 35, 36 | path-injection | photo browse/serve/create | 5: fixed (`isWithinDir`). 35, 36: contained by `resolveImagePath`. 32, 33: admin-only folder source creation, by design. |
| 15 | incomplete-multi-character-sanitization | Microsoft calendar `stripHtml` | Fixed: repeat until stable |
| 11–14 | incomplete-url-substring-sanitization | test mocks | Fixed: hostname equality |
| 6–10, 18 | request-forgery | status checks, Pi-hole, art cache | Won't fix: admin + CSRF only, fetching admin-configured LAN services by design. The art cache validates every redirect hop. |

### CI follow-up

The first PR analysis reported the four OAuth calls again as new alerts
(#49–#52): CodeQL tracked taint through `err.name` and `err.code`.
`errorSummary` now reports only names and codes from fixed allowlists (anything
else becomes `OtherError`). Typecheck, lint and the backend suite (874 tests)
pass after the change.

Alerts not closed by the rescan of `main` after merge are dismissed with the
reasons above.
