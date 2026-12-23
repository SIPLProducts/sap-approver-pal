# Vehicle Master Approvals: single-line, complete quantities

## What I found
- Both columns already have `white-space: nowrap` on header and cells. A text wrap there should not be possible, so I need to look at the real screen before changing it.
- In your latest preview Execute, the values reached the screen as numbers: `23.89` and `22`, not `23.890` and `22.000`. The trailing zeros are dropped when the SAP response is read, before the table shows it. This is the most likely reason the values still look wrong.

## Steps
1. Confirm the cause: capture the raw SAP text for one `VM_APPROVALS-GET_API` Execute (read-only, no Approve or Reject) and check whether SAP sends `23.890` or `23.89`.
2. Keep the exact values: when SAP sends `VEHICLECAP` and `NETWT` as numbers, keep their original text (for example `23.890`, `22.000`) for this screen's display only. Approve and Reject payloads stay as they are today.
3. Single line and width:
   - Add explicit `white-space: nowrap` on the header and data cells of these two columns, with no ellipsis or clipping.
   - Give both columns a minimum width that fits their full header text, so neighbouring columns do not overlap.
   - All other columns, colours, fonts and spacing stay the same.
4. Verify: tests for exact values (`23.890`, `22.000`, `12.495`, `11.246`, blanks shown as `—`), and a browser check at 1280px and your 1154px width that every row shows each value whole on one line with no overlap.

## Technical details
- Raw response parsing: `src/lib/sap/sap.functions.ts` (`JSON.parse(rawText)` around line 112) turns `23.890` into `23.89`. Fix: before parsing, quote numeric literals only for `VEHICLECAP` and `NETWT`, and only for the `VM_APPROVALS-GET_API` call (opt-in flag), so other SAP APIs are untouched. Put this in a small pure helper with tests.
- Table: in `cloudscape-approval-table.tsx`, apply the existing `singleLine` option to the header `<th>` as well (inline `whiteSpace: "nowrap"`), and allow a per-column width; in `imw.vehicle-master-approvals.tsx` set `minWidth` for the two columns to fit their headers (about 260px and 200px).
- No SAP API Settings or sync-script changes.
