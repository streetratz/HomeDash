# <App> UI audit — <scope>

<date> · revision `<sha>` (<branch>, clean/dirty) · report only, no source changed

Evidence: `shots/` (<n> states), `sweep.json`, `probe.json`, `summary.md`.
Data: <synthetic fixture / mocks>. Viewports: <list>. Schemes: <list>.

## 1. Prior audit review (if any)

Right and still valid · Missed · Stale (revision/line numbers) · Wrong.

## 2. Method

Routes × interactions × viewports × schemes; automated checks; probes; static scan;
manual verification (list scripts). Clean results worth keeping.

## 3. Findings

### Critical / High

| #   | Where (route + file:line) | Devices | Finding (with number/screenshot) | Fix (pattern ref) |
| --- | ------------------------- | ------- | -------------------------------- | ----------------- |

### Medium

(same table)

### Low

Bulleted, one line each.

### False positives checked

- <suspected issue> — disproved by <script/step>.

## 4. Restructure proposals

Per area: today (measured) → proposal (pattern Pn) → acceptance numbers.

## 5. Themes (if asked)

Feasibility, mapping table per family, decisions needed.

## 6. What's good (keep)

## 7. Suggested sequence

Slices in order, each with the repository's planning/approval gates.
