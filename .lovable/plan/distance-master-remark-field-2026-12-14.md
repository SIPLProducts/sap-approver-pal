# Distance Master REMARK field

## Changes

1. **Response table**
   - Add **Remark** immediately after **Distance** in `src/routes/_authenticated/imw.distance-master.tsx`.
   - Bind the column to each row's `REMARK` value returned by `DM_GET_API`.
   - Use the existing table input style so the remark is editable in both New Record and non-New Record modes.
   - Update only the edited row, preserving its latest entered value for subsequent actions.

2. **Save and Change payloads**
   - Add `REMARK` to every selected row sent through `DM_SAVE_API` under `SAVE[].REMARK`.
   - Add `REMARK` to every selected row sent through `DM_Change_API` under `modify[].REMARK`.
   - Pass the current edited value dynamically as a string; use an empty string when the value is blank or missing.
   - Preserve the existing payload wrappers, selected-row behavior, other fields, numeric Distance conversion, SAP response handling, and refresh-after-success behavior.

3. **SAP API Settings**
   - Add the `DM_GET_API` response mapping `[].REMARK` → `remark`.
   - Add `SAVE[].REMARK` to `DM_SAVE_API` request fields after `SAVE[].DISTANCE`.
   - Add `modify[].REMARK` to `DM_Change_API` request fields after `modify[].DISTANCE`.
   - Regenerate `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql` together using `scripts/generate-sap-sync.py`.

4. **Verification**
   - Add focused tests confirming Save and Change include the latest per-row remark while preserving all existing fields and payload wrappers.
   - Run the relevant tests and typecheck/build checks.
   - Verify the API field mappings and generated sync scripts contain the three new REMARK entries.

## Unchanged

- No changes to Delete, Execute request parameters, selection behavior, permissions, other IWM screens, existing API endpoints, or visual styling.
- No live Save or Change request will be submitted to SAP merely for testing.
