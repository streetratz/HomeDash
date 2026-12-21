# Implementation Plan: Shared Widget States (#66)

**Spec**: [spec.md](./spec.md)

## Approach

1. Add `components/widgets/WidgetState.tsx`: a discriminated union on `kind`
   (`loading`, `error`, `unconfigured`, `empty`). Error requires `onRetry`;
   unconfigured and empty accept an optional link or button action. Errors
   render `role="alert"`, loading renders `role="status"` with
   `aria-live="polite"`, and every state carries `data-widget-state`.
2. Replace `WidgetErrorState` and each widget's hand-built states. Order the
   checks as unconfigured → error (when there is no cached data) → loading →
   empty.
3. `useAllTodoItems` returns `isError`, `isRetrying` and `retry`, where retry
   refetches only failed lists.
4. Update widget smoke-test copy, make the To-do error case run with a second
   list still loading, and add `WidgetState` unit tests.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API, auth or data-path change. Action links are fixed internal paths. |
| LAN boundary | Unchanged. |
| Data | No schema or stored-data change; upgrade gate passed. |
| UI | Light and dark screenshots of the error and not-set-up states reviewed; `design-taste` and `emil-design-eng` review recorded. |
| Testing | `WidgetState` unit tests (roles, Retry, actions, compact variant); smoke table covers every widget state, with To-do error-over-loading. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
