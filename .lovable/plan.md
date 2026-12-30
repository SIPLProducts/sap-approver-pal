# Average Selling Rate column alignment

## Goal
Keep every Average Selling Rate value on one line and aligned to the same left edge, including decimals and comma-formatted values. Preserve the table design, SAP integration and approval functionality.

## Confirmed current state
- The screen already specifies left alignment, single-line display and a minimum width of 180 for `AVG_RATE`.
- The shared table skips numeric right alignment for explicitly left-aligned columns and applies no-wrap styling to single-line headers and cells.
- The shared table currently leaves left-aligned cell `textAlign` implicit rather than setting it explicitly.

## Implementation steps
1. Inspect the running screen's header and response cells to confirm their computed alignment, wrapping and text positions. If the available response has no rows, use the actual table with representative rows for layout checks and report the live-data limitation.
2. If the issue reproduces, make the smallest presentation-only correction so this column's header and every cell use explicit left alignment and `white-space: nowrap`. Keep any adjustment scoped to Average Selling Rate; preserve other columns and raw displayed values.
3. Retain the current width unless layout checks show the column requires more room. Do not modify requests, payloads, approvals, rejection, selection, filtering or pagination.
4. Check whole numbers, decimals, comma-formatted values and long values across multiple pages at desktop and narrow widths. Verify consistent left edges, single-line display and no clipping.
5. Run existing relevant tests and check the latest build results. If preview already displays correctly, report that result rather than make redundant changes; identify deployment of the current version as the next check for a published-site discrepancy.

## Technical scope
Primary screen: `src/routes/_authenticated/imw.average-selling-rate-approvals.tsx`.
Review the shared table only to trace styling; do not change unrelated table behavior. No SAP API Settings, database or payload changes. Do not submit real Approve or Reject requests for verification.
