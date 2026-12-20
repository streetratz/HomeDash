# Implementation Plan: Widget Correctness

**Branch**: `070-widget-correctness` | **Date**: 2026-12-21 | **Issue**: #30

## Summary

1. **Containment (#86)**:
   - `WidgetErrorBoundary` wraps each widget in `WidgetRenderer`. It shows a
     themed fallback with a retry, and resets when the widget's config changes.
   - The root route gets an `errorElement` with a themed page.
   - Stocks normalises `groups` to an array.
2. **System Status (#31)**: Pass the object body to `apiClient.post` instead of
   a pre-encoded string. Show an error state with a retry.
3. **Iframe (#33)**:
   - Hide `iframe` from the picker with a registry flag.
   - The display component renders a titled link card.
   - The CSP is unchanged.
4. **Calendar (#34)**: A `useLocalDay()` hook returns today's date key. It
   updates on a timer scheduled for the next local midnight and on
   `visibilitychange`. The range memo depends on it.
5. **Photos (#35)**:
   - Route URL-list sources to their manifest and image endpoints.
   - Build image URLs with `encodeURIComponent` on raw keys, and decode keys
     safely.
6. **Duplicate (#44)**: The backend duplicate copies App Shortcuts
   groups/shortcuts (with new IDs, preserving order) and per-breakpoint layouts.
7. **Small fixes (#45)**:
   - Docker sorts and then caps.
   - Coordinate checks use `!= null` instead of truthiness.
   - The minute clock aligns to the minute boundary and resyncs on visibility.
8. **Default dashboard (#46)**:
   - `GET /api/user/preferences` adds `fallbackDashboardId`: the admin default
     for the device, else the oldest dashboard that applies to it.
   - The dashboard page uses it when no preference is set, so a newly created
     first dashboard is selected without writing a preference. Dashboard
     mutations invalidate the preferences query.
9. **Stocks settings (#47)**: Hide the no-op toggles, keep their stored fields,
   and delete the unused hooks.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No new endpoints. The CSP stays restrictive. The duplicate path re-uses existing admin authz. |
| LAN boundary | No new outbound calls. |
| Resilience | Widget-level containment is the main goal. Error states replace infinite loading. |
| Performance | Midnight and minute timers are single timeouts, re-armed on change. No new polling. |
| Testing | A focused test per FR that fails without the fix. Positive and negative tests for duplicate. |
| Docs/SemVer | User-visible behaviour fixes only. Iframe removed from the picker (existing tiles still render). Patch. |

**Result**: PASS.
