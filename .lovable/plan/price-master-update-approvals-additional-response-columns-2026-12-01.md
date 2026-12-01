# Price Master Update Approvals: additional response columns

## Requested change
Show these `PMUA_FETCH_API` response values immediately after **Price**, in this order:

1. **AVG_SELL — Average Selling Rate:** read-only text.
2. **FIN_RATE — Financial Base Rate:** read-only text.
3. **CHECK_90 — 90% Exception Billing:** a read-only checkbox, matching Price Master Update.

For each row, CHECK_90 is checked when its value is `X` or `x` (including surrounding whitespace), and unchecked for blank, missing, or other values. This checkbox is only a response indicator, not a row-selection control.

## Preserve existing behavior
- Display the new columns for Pending, Approved, and Rejected results.
- Keep existing table styling, filters, pagination, remarks editing, and Pending-only row selection unchanged.
- Do not change Execute, Approve, or Reject requests, API settings, response processing, or business logic.
- Leave the Price Master Update screen unchanged.

## Technical details
- Extend the column definitions and cell rendering in `src/routes/_authenticated/imw.price-master-approvals.tsx`.
- Reuse the existing Checkbox component and browser-safe `isPriceMasterCheck90Checked` helper used by Price Master Update; handle the checkbox before the blank-value text fallback.
- Retain the route’s existing title and descriptions; add the required Open Graph type and Twitter card metadata.

## Verification
- Run the existing response-flag tests covering `X`, `x`, blank, missing, and other values, plus per-row independence.
- Check the app for errors and verify the column order and checkbox states with authenticated SAP results where available.
- Confirm Pending row selection and approval actions remain unchanged; report any sign-in or SAP access blocker rather than claiming live verification.