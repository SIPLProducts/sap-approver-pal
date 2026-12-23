# Financial Year Base Rate Approvals: left-align all base rates

Make every Financial Base Rate value start at the same left edge as its header and the other text columns, regardless of whether it is a whole number, decimal, or comma-formatted value.

## Changes

1. In `src/routes/_authenticated/imw.financial-year-base-rate-approvals.tsx`, apply the shared table's existing `align: "left"` option only to the `FIN_RATE` column.
2. Keep the existing `singleLine` setting and 180px minimum width so the header and every value remain on one line without wrapping or overlapping.
3. Leave the shared table component and every other column and screen unchanged. The existing left-alignment option prevents decimal values from being automatically moved to the right and displays their original response text.
4. Preserve all Execute behavior, status filters, search, pagination, row selection, Approve/Reject behavior, API integrations, payloads, and SAP API Settings.

## Verification

- Check the header and all populated response rows at 1280px and the user's 1154px preview width.
- Include whole numbers, decimals, comma-formatted values, and long values; confirm each starts at the same left edge as the Financial Base Rate header and stays on one line inside its column.
- Use only read-only Execute checks; do not send Approve or Reject requests. If the checked live plants still return no rows, use the same populated table fixture for the visual verification and report that limitation.
- Run the existing focused approval-table tests and confirm the project checks remain clean. This alignment-only change needs no new business-logic test.
