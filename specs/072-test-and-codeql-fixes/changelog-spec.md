# Specification Changelog

## CH-01 — 2026-12-21

- Created the specification for #76, #89, #91 and #92.

## CH-02 — 2026-12-21

- FR-005: logged error names and codes now come from a fixed allowlist. The
  PR's CodeQL check still flagged the four OAuth logs, because the name and
  code were copied from an error raised by a request that carried the client
  secret.
