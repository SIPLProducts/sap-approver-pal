# Vehicle Master Approvals: exact, single-line quantities

## Confirmed current behavior
- `VEHICLECAP` and `NETWT` already use the raw-response display helper and opt out of the shared table’s amount rounding.
- The shared table currently applies a no-wrap class to its cells, but this request’s signed-in rendering has not been verified in the browser.
- Existing tests cover exact strings such as `23.890` and `22.000`.

## Changes
1. Keep the existing raw-response display for both columns. Do not convert strings to numbers, round, group, or remove trailing zeroes.
2. Explicitly enforce single-line, non-clipped content for these two columns only. Preserve their current alignment, headers, table appearance, and horizontal scrolling.
3. Leave Execute, selection, filtering, pagination, Approve, Reject, permissions, and all SAP requests unchanged. No SAP API Settings or deployment SQL changes are needed.

## Technical details
- Add an optional column-level single-line display setting to the shared approval table, enabled only for `VEHICLECAP` and `NETWT` in Vehicle Master Approvals.
- Apply explicit `whiteSpace: "nowrap"` and non-truncating content styling to the opted-in cells, without changing default rendering for other columns or screens.
- Retain the existing `preserveRaw` option and raw quantity helper.

## Verification
- Run the focused raw-quantity and shared-table tests, covering `23.890`, `22.000`, and longer precision strings.
- Check the running table in a browser with controlled sample responses, verifying exact text, computed no-wrap styling, and single-line rendering at the standard viewport and a narrower viewport.
- Do not send real SAP approval or rejection requests during verification. If authenticated browser verification cannot be completed, report that limitation explicitly.
- Review the project checks after the changes.
