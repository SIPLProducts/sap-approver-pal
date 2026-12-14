# Price Master Update Approvals: six new response fields and payload keys

## What changes on the screen
The response table gets six new read-only columns, placed right after **90% Exception Billing**, in this order:

| SAP key | Column title |
|---|---|
| PREV_PRICE | Previous Price |
| STD_PRICE | Standard Price |
| PERCENT | Total Percentage |
| CURR_PERCT | Current Percentage |
| TYPE | Type |
| APPROVE_BY | Approve By |

- Each cell shows the value SAP returns for that row from `PMUA_FETCH_API`; empty values show "—" like the other columns.
- Previous Price and Standard Price use the same number formatting as Price; the other four show the text as returned.
- Shown for Pending, Completed and Rejected results. Row checkboxes stay Pending-only; filters, pagination, remarks editing and existing columns are unchanged.

## What changes in Approve and Reject
- `PMUA_APPROVE_API` (`Approve` array) and `PMUA_REJECT_API` (`reject` array) send the six keys for every selected row, with the row's original SAP values.
- If SAP did not return one of them for a row, the key is still sent with an empty string.
- All existing keys (including AVG_SELL, FIN_RATE, CHECK_90), methods, endpoints, confirmation, SAP messages and table refresh stay as they are.

## SAP API Settings
- `PMUA_APPROVE_API`: add request fields `Approve[].PREV_PRICE`, `Approve[].STD_PRICE`, `Approve[].PERCENT`, `Approve[].CURR_PERCT`, `Approve[].TYPE`, `Approve[].APPROVE_BY` (source column, sort order 51–56).
- `PMUA_REJECT_API`: the same six as `reject[].…` (sort order 51–56).
- `PMUA_FETCH_API`: add response mappings `[].PREV_PRICE`, `[].STD_PRICE`, `[].PERCENT`, `[].CURR_PERCT`, `[].TYPE`, `[].APPROVE_BY` (sort order 48–53).
- Regenerate `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql` together with `scripts/generate-sap-sync.py`.

## Technical details
- `src/routes/_authenticated/imw.price-master-approvals.tsx`: insert the six entries in `COLUMN_DEFS` after `CHECK_90` (PREV_PRICE/STD_PRICE `amount`, the rest `text`). For Type, the cell reads `TYPE`, falling back to `Type` if SAP returns that casing.
- `src/lib/imw/price-master-approvals-payload.ts`: extend `withApprovalFields` to also ensure PREV_PRICE, STD_PRICE, PERCENT, CURR_PERCT, APPROVE_BY (`?? ""`), and TYPE only when neither `TYPE` nor `Type` is already on the row, so the row's own key is never duplicated or renamed.
- `price-master-approvals-payload.test.ts`: add tests that both payloads carry the six keys with row values, missing values become `""`, and an existing `Type` key is kept as-is.
- Database rows inserted with an idempotent guard; verify with a query, run tests, check the build entry, commit.
- No real Approve/Reject will be sent to SAP for testing.
