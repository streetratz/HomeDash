# Spec Changelog
- [CH-01](#ch-01)
- [CH-02](#ch-02)
- [CH-03](#ch-03)
- [CH-04](#ch-04)
- [CH-05 : Two-way Microsoft task sync](#ch-05)

<a id="ch-01"></a>
## CH-01 : Microsoft device sign-in : 2026-Dec-28 0605 AEDT
Changed: Use shared Microsoft device consent and reconnect for To Do.

<a id="ch-02"></a>
## CH-02 : List header actions : 2026-Dec-28 0651 AEDT
Changed FR-026 and empty lists: allow Microsoft task creation and list-specific completion filters.

<a id="ch-03"></a>
## CH-03 : Collapsible list headers : 2026-Dec-28 0659 AEDT
Added FR-026a to match Docker group disclosure and remember collapsed lists locally.

<a id="ch-04"></a>
## CH-04 : Grouped pagination : 2026-Dec-28 0728 AEDT
Changed the max-items scenario to prioritize open tasks and page each expanded list independently.

<a id="ch-05"></a>
## CH-05 : Two-way Microsoft task sync : 2026-Dec-28 1218 AEDT

**Type**: New FR / Revised

**Summary**: Make the Microsoft task cache reflect confirmed Graph changes and refresh automatically.

| ID | Description |
|----|-------------|
| FR-006a | Require list ownership and a matching account grant for Microsoft writes. |
| FR-013, FR-013a | Share scheduled and manual sync work, report counts and failures, and reject incomplete or stale snapshots. |
| FR-013b | Apply Graph writes first and specify date and priority mappings. |
| FR-026 | Add detailed task editing and Microsoft deletion confirmation. |
| Stories 2 and 4, edge cases 5 and 6 | Specify failure recovery, throttling and complete pagination. |
