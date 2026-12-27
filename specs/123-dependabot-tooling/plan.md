# Implementation plan

Align the build and test tools, regenerate the lockfile with pnpm, then
compare resolved versions to the repository alerts. Exercise the full test
and build paths, browser startup and isolated schema generation.

## Constitution Check

Keep release values and database contracts unchanged. No advisory exclusions,
test skips or registry-specific lockfile URLs. Keep UI work separate.
