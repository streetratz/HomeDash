# Implementation Plan: Microsoft device sign-in
**Branch**: `120-microsoft-device-login` | **Date**: 2026-12-28 | **Spec**: [spec](spec.md)

## Summary
Extend the existing OAuth service and both Settings entry points. Use the consumers authority for all Microsoft grants, including legacy personal accounts. Leave Google unchanged.

## Technical Context
T015: Keep widget actions outside the scroll region. Compare the draft against the opening snapshot and confirm dismissal including browser Back. Preserve legacy compact behavior with a single agenda location switch. Check live and draft editors with synthetic data.

T013–T014: Sync newly enabled Microsoft sources after commit. Keep birthdaySourceIds optional and restricted to selected widget sources; existing layouts need no migration. Test the agenda, month and collapsed collection controls with synthetic data.

Follow-up #171: extend the existing admin create endpoint with owner and scope checks, post titles to Graph before caching, and keep per-list visibility overrides local to each mounted widget. No new schema. Use mock Graph responses and disposable dashboard fixtures.

Fastify, Zod, Drizzle/SQLite, React, TanStack Query and Radix. Add nullable granted scopes; old rows remain unknown until refresh or reconnect. Test migration and mocked endpoints, then Settings with Playwright.

Share Docker's device-local group preferences with To Do using distinct widget keys. Verify collapse, draft retention and header layout with synthetic lists.

Page filtered To Do groups locally using the configured limit per list. Verify open-first ordering, independent expansion and collapsed overflow with synthetic data.

T010: Discover personal calendars on demand from Graph. Add a nullable provider calendar ID; existing null Microsoft rows represent the default until mapped. Save owner-scoped selections transactionally, keeping dashboard references and local names. Use one Today action with household date precedence for collections. Test upgrades, selection, scoped sync and date navigation.

T011: Open cached, redacted event details from both calendar views. Create Microsoft events with admin, CSRF, source ownership and delegated grant checks, using a Graph transaction ID for retries. Test only against synthetic accounts.

T012: Preserve meeting destinations in the existing description projection, normalize invitation whitespace and render validated web links as native anchors. Keep redaction unchanged and verify with synthetic invitations.

## Constitution Check
Admin and CSRF guards; session-bound, short-lived in-memory grants. Fixed HTTPS destinations, bounded waits, encrypted persistence, no provider errors in responses. LAN core remains offline. Touch and keyboard accessible. Only synthetic fixtures in evidence. No deployment or real account required for local tests.
