# Two-way Microsoft calendar and tasks (#166)

## User Scenarios & Testing

1. An administrator creates, changes and removes a personal Outlook appointment in agenda or month view. A stale edit offers reload; meetings and non-Microsoft sources stay read-only (#169, #170).
2. A list owner adds, edits, completes and deletes Microsoft tasks. Refused writes leave the provider state visible. Local lists continue to work (#171).
3. Changes made elsewhere reach the dashboard automatically. An administrator can disable or reschedule To Do sync (#172).

## Requirements

Require authenticated owner access, CSRF for mutations, validated input and Graph-first writes. Preserve unchanged notes, date-only values and recurring series. Confine recurrence changes to one occurrence. Never apply incomplete task snapshots as deletions. Serialize conflicting operations, respect throttling and isolate account failures. Keep edit controls out of kiosk and public views. Preserve drafts on failure and confirm destructive actions.

## Success Criteria

Exercise positive and negative Graph responses, permissions, partial sync, startup and browser flows with synthetic data. Separately confirm create/edit/delete and inbound changes on a LAN deployment before closing the epic. Do not use a live account in automated validation.

## Assumptions

Use the existing personal account consent and calendar selection. No meeting invitations, series edits, list management, Google writes or new credentials.
