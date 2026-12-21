# Implementation Plan: Widget Render Smoke Tests

**Spec**: [spec.md](./spec.md)

## Approach

1. **Harness**: `widgetSmoke.test.tsx` stubs `apiClient` methods with a
   path-to-fixture map. A `PENDING` marker returns a promise that never settles,
   for the loading state. Each case renders the registry `DisplayComponent`
   inside a fresh `QueryClient` and `WidgetErrorBoundary`. Only the Spotify Web
   Playback SDK hook is mocked, and the date is fixed.
2. **Table**: `WIDGET_CASES` has one entry per registry type. Each state is
   either a case with fixtures and assertions, or `{ na: reason }`. A table test
   fails if the table and the registry drift apart.
3. **Guards in every case**: the error boundary did not trigger, no unmapped API
   path was requested, and nothing was logged through `console.error`, which
   also catches React act warnings.
4. **Retry backoff**: Pi-hole hard-codes `retry: 3` with backoff. Only its error
   case runs those waits instantly, through TanStack Query's `timeoutManager`.
5. **Contract**: `registry.contract.test.ts` checks keys, names, categories,
   icons, components, default configs, grid minimums and config forms.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Test-only; no runtime change. |
| LAN boundary | No change. |
| Data | No change. |
| UI | No change. The state problems found are tracked in #100. |
| Testing | +80 frontend unit tests (334 total). |
| Docs/SemVer | Main Version patch bump; no user-facing CHANGELOG entry (tests only). |

**Result**: PASS.
