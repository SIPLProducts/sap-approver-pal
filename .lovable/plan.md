# Distance Master: single-line Distance values, "Remarks" column header

## What you will see

- **Distance Master Approvals** — every Distance value sits on one line, in the same position down the column. Today `27` and `50` start at the left edge while `131.20` is pushed to the right edge of its cell, so the column does not read as a straight line.
- **Distance Master** and **Distance Master Approvals** — the column header now reads **Remarks** instead of **Remark**.

Nothing else changes: same columns, same order, same filters, same Execute / Approve / Reject / Save / Change / Delete requests, same popup behaviour.

## Why the Distance column looks crooked

The shared response table automatically right-aligns any value that looks like a decimal number. `131.20` matches that rule, `27` and `50` do not, so the three values line up differently. The cells already refuse to break onto a second line, so the fix is about keeping every value on one line in the same position.

## Changes

1. **Shared table (`src/components/aws/cloudscape-approval-table.tsx`)** — a column can now explicitly ask for left alignment, which turns off the automatic decimal right-alignment for that column only. Columns that do not ask for it behave exactly as they do today, on every other screen.
2. **Distance Master Approvals (`src/routes/_authenticated/imw.distance-master-approvals.tsx`)** — the Distance column asks for left alignment, and its header label changes from `Remark` to `Remarks`.
3. **Distance Master (`src/routes/_authenticated/imw.distance-master.tsx`)** — the Distance column header changes from `Remark` to `Remarks`. Its Distance field is a text box, which already shows one value per line, so it needs no other change.

The SAP field name stays `REMARK` everywhere. Only the words shown above the column change, so no API payload, response mapping, or SAP API Settings entry is touched and the environment sync scripts do not need regenerating.

## Technical details

- `CloudscapeColumn.align` widens from `"right"` to `"right" | "left"`.
- In the cell renderer, the decimal auto-alignment is skipped when a column declares `align: "left"`; the existing `whitespace-nowrap` cell styling stays as the guard against line breaks.
- Header label edits: `HEADER_LABELS.REMARK` in the approvals route, and the `header` string of the REMARK column in the Distance Master route.

## Verification

- Typecheck and build.
- Open both screens in the preview, run Execute, and confirm the Distance values line up on one line and the header reads **Remarks**.
- No Approve, Reject, Save, Change or Delete is submitted against SAP.
