# 01 — Portable sources

[Index](readme.md) · [Checks](01-checks.log)

## Commands Run
Node 24, shell syntax, offline frozen install, full lint and diff checks passed.

## Errors & Fixes
An initial pnpm generation hook left a checksum, rejected by a normal frozen
install. Regenerated without transient hook metadata. Compared to main:
only 1,182 archive URLs removed; all versions and hashes unchanged.

## Phase Checkpoint
Local checks passed. Dependabot verification needs the updated default branch.
