# Feature Specification: System Status Down Response Time (#142)

**Issue**: #142
**Status**: Implemented

## Problem

System Status showed a response time, often "0ms", for services that never
answered. `checkOne` measured the time until the error (refused connection, DNS
failure or timeout) and reported it as `responseTimeMs`.

## Requirements

- **FR-001**: When no HTTP response is received, the check returns
  `responseTimeMs: null`, so the widget shows no time.
- **FR-002**: A response with an unexpected status code keeps its measured
  response time and stays Down.
- **FR-003**: The error message is still returned unchanged.

## Out of scope

- Showing the error reason in the widget (the optional idea in the issue). The
  row is already tight on small tiles; this can be a follow-up.

## Success criteria

- Backend tests cover a refused connection and a timeout (null), and a wrong
  status (number). The null case fails against the old code.
- The widget test checks that a Down row with no time shows no "ms" value.
