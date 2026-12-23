# Financial Year Base Rate Approvals: single-line base rates

Keep every Financial Base Rate value on one line, with its header and cells clearly contained in their own column, without changing the existing approval workflow.

## Changes

1. Update only the `FIN_RATE` column in `src/routes/_authenticated/imw.financial-year-base-rate-approvals.tsx`:
   - Enable the shared table's existing `singleLine` option, which applies `white-space: nowrap` and prevents word breaking on both the header and every response cell.
   - Increase this column's minimum width from 120px to 180px so the header and complete values have adequate space.
2. Leave the shared table component unchanged; its existing option already provides the required header and cell behavior.
3. Preserve the current value formatting and alignment, Execute behavior, status filters, search, pagination, row selection, Approve/Reject payloads, confirmations, and all other columns and screens.
4. Make no SAP API Settings, request/response mapping, or sync-script changes.

## Verification

- Run a signed-in, read-only Execute with an available plant and inspect the Financial Base Rate header and every returned row across all result pages.
- Check at 1280px and the user's 1154px preview width that each value stays on one line, remains inside its own cell, and does not overlap adjacent columns.
- Do not send any Approve or Reject request during verification.
- Run the existing focused approval-table tests and confirm the project checks report no errors. This presentation-only change needs no new business-logic test.
