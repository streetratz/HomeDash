# Implementation Plan: System Status Down Response Time (#142)

**Spec**: [spec.md](./spec.md)

## Approach

1. `backend/src/services/statusCheckService.ts`: the `catch` path returns
   `responseTimeMs: null`. The type, the DB column and the widget already allow
   `null`.
2. Tests in `backend/tests/unit/statusCheckCache.test.ts` and
   `StatusControlLabels.test.tsx`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No change to authentication, input or outbound requests. |
| LAN boundary | Unchanged. |
| Data | No migration; the column is already nullable. Upgrade gate run against a `main` database. |
| UI | The widget code is unchanged; Down rows no longer show a bogus time. |
| Testing | 2 backend tests (one fails without the fix) and 1 widget assertion. Full suites. |
| Docs/SemVer | CHANGELOG `Fixed`; Main Version patch bump. |

**Result**: PASS.
