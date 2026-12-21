# Implementation Plan: Backend Route Tidy-up

**Spec**: [spec.md](./spec.md)

## Approach

1. **Guards**: A one-off codemod moved inline guards at the top of handlers into
   `{ preHandler: [...] }`. `requireAuth` became `requireAuthHook`, and was
   dropped when `requireAdmin` (which already authenticates) was present. Guards
   were appended to any existing `preHandler` array, so earlier hooks such as
   rate limiters keep running first. Fastify runs `preHandler` hooks in order and
   stops at the first thrown error, so the handler never runs for a rejected
   request, as before.
2. **Modules**: `api/weather.ts` takes `/api/admin/weather`, `/api/weather` and
   `/api/geocode`. `api/admin-assets.ts` takes the logo and background uploads.
   Both register from `api/index.ts`.
3. **Inventory test**: Registers all routes on a bare Fastify instance and reads
   each route's `onRequest` and `preHandler` hooks by function name.
   `requirePermission` now returns a named function so the test can recognise
   it.
4. **Frontend**: Remove `showDivider` from `WidgetWithActions`.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Authorization semantics unchanged; guards still run before any handler code. The new inventory test makes default-deny enforceable. |
| LAN boundary | No new endpoints or outbound calls. |
| Data | No schema change. |
| UI | No visible change. |
| Testing | Full backend suite plus six inventory tests; frontend unit suite. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
