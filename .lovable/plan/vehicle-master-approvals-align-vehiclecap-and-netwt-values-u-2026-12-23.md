# Vehicle Master Approvals: align VEHICLECAP and NETWT values under their own headers

## What is wrong today

Both columns already stay on one line, but the values inside one column do not line up with each other:

- A value with a decimal point (for example `23.89`) is pushed to the right edge of its column.
- A whole value (for example `22`) stays at the left edge of its column.
- The headers stay at the left edge.

Because the "Material Qty - RTO-CAPACITY (in Tons)" column is wide, a right-pushed `VEHICLECAP` value ends up sitting next to the "Material Net Weight * 90%" column, far from its own header, so it looks as if the value belongs to the neighbouring column.

```text
Today
| Material Qty - RTO-CAPACITY (in Tons) | Material Net Weight * 90% |
|                                 23.89 | 22                        |
| 25                                    |                     22.50 |

After
| Material Qty - RTO-CAPACITY (in Tons) | Material Net Weight * 90% |
| 23.89                                 | 22                        |
| 25                                    | 22.50                     |
```

## Change

1. In Vehicle Master Approvals, make every `VEHICLECAP` and `NETWT` value start at the left edge of its column, directly under its header, in every row and on every page.
2. Keep both headers and values on one line, and keep the values exactly as SAP returns them (no rounding, no truncation).
3. Keep the column widths sized to the header text so no value can reach into the next column.
4. Leave every other column, the other screens that share this table, Execute, Approve, Reject, selection, search and paging unchanged.

## Checks

- Sign in to the preview, run a read-only Execute for a plant, and confirm on every page, at 1280px and at the 1154px preview width, that each `VEHICLECAP` and `NETWT` value starts at the same left position as its header, stays inside its column and stays on one line.
- Run the existing vehicle quantity and shared table tests.
- No Approve or Reject is sent during checks.

## Technical details

- Cause confirmed in `src/components/aws/cloudscape-approval-table.tsx`: `isDecimalValue(raw)` sets `textAlign: right` per cell, so `"23.89"` is right-aligned while `"22"` is not; the header is only right-aligned when `align === "right"`.
- Fix in `src/routes/_authenticated/imw.vehicle-master-approvals.tsx` only: add `align: NUMERIC_FIELDS.has(field) ? "left" : undefined` to the column definition. This uses the existing `align: "left"` option already used for Distance in Distance Master Approvals; it also skips `formatAmount`, so raw values stay untouched (`preserveRaw` and `singleLine` stay).
- Keep `minWidth` 300 / 230 (header widths); no shared table change is needed.
- Add a case to `src/test/cloudscape-approval-table.test.tsx` asserting that a left-aligned column renders a decimal and a whole value without `text-align:right`.
- No SAP API Settings, payload or sync-script changes.
