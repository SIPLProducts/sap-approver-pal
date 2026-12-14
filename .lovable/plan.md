# Distance Master Approvals: move Remark after Approver, keep Distance on one line

## What changes

Two presentation-only changes on the Distance Master Approvals response table:

1. **Column order** — Remark moves to sit immediately after Approver.
   Current: Plant · Customer · Distance · **Remark** · Updated Person · Approver · Status
   New: Plant · Customer · Distance · Updated Person · Approver · **Remark** · Status

2. **Distance values stay on a single line** — the Distance cell is given an explicit
   single-line treatment so its value can never break onto a second line, whatever the
   column width.

Everything else stays exactly as it is: the same columns, the same labels, the same
look, the same Execute / Approve / Reject behaviour, the same row selection rules,
the same search, pagination, and the same SAP API integrations and payloads.

## Technical details

- `src/routes/_authenticated/imw.distance-master-approvals.tsx`
  - `RESPONSE_FIELDS` reordered to
    `["WERKS", "KUNNR", "DISTANCE", "UPDATED_BY", "APPROV_BY", "REMARK", "STATUS"]`.
    The columns are generated from this array, so this alone moves the column.
  - `HEADER_LABELS` is a key-to-label map and needs no change.
  - The `DISTANCE` branch of the cell renderer returns its value wrapped in a
    `<span className="whitespace-nowrap">`, making the single-line guarantee explicit
    for this column. No `minWidth`, alignment, or styling change.
- No change to `src/components/aws/cloudscape-approval-table.tsx` (shared by many
  screens), to `src/lib/imw/distance-master-payload.ts`, to any SAP API settings,
  request/response mappings, or the sync scripts.
- The Approve and Reject payload builders read fields by name, not by table order,
  so moving the column cannot affect what is sent to SAP.

## Verification

- Run the existing Distance Master payload tests.
- Typecheck the project and check the build log for errors.
- Confirm the rendered column order and that Distance values render on one line.
