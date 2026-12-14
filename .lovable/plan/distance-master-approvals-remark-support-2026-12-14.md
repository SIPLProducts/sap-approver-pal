# Distance Master Approvals — REMARK support

## Response table

- Add `REMARK` to the Distance Master Approvals response table immediately after **Distance**, using the value returned by `DM_APPROVALS_GET_API`.
- Display it as a read-only **Remark** column, using the table’s existing blank-value presentation.
- Preserve Pending-only row selection, Completed/Rejected behavior, filters, pagination, styling, and all existing columns.

## Approve and Reject payloads

- Add `REMARK` to the existing `approve` object sent through `DM_APPROVALS_APPROVE_API`.
- Add `REMARK` to the existing `Reject` object sent through `DM_APPROVALS_REJECT_API`.
- Read the value dynamically from each selected row; send an empty string when the row value is missing or null.
- Preserve every existing payload field, numeric Distance conversion, logged-in SAP user behavior for `APPROV_BY`, one-request-per-selected-row behavior, Reject confirmation, SAP response messages, and table refresh.

## SAP API Settings

- Add the `DM_APPROVALS_GET_API` response mapping `[].REMARK` with target column `remark`.
- Add optional, blank-default request mappings `approve.REMARK` to `DM_APPROVALS_APPROVE_API` and `Reject.REMARK` to `DM_APPROVALS_REJECT_API`, using the existing `column` source.
- Append the new mappings without changing existing field mappings, endpoints, methods, credentials, or other APIs.
- Regenerate both `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql` together with `scripts/generate-sap-sync.py`.

## Verification

- Add focused payload tests proving that each selected row’s Remark is passed to Approve and Reject, missing values become empty strings, and existing fields and Distance conversion remain unchanged.
- Run the relevant tests and the project typecheck/build checks.
- Do not submit real SAP Approve or Reject operations merely for testing; report any live verification limitation separately.

## Technical details

- Update `src/routes/_authenticated/imw.distance-master-approvals.tsx` for the column and payload integration.
- Use the existing Distance Master payload-helper/test pattern in `src/lib/imw/distance-master-payload.ts` and `src/lib/imw/distance-master-payload.test.ts` for testable approval serialization.
- Update only the three named SAP API configurations in the database, then regenerate the two configuration scripts.
