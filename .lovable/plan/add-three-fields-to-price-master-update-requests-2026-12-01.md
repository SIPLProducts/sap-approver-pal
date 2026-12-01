# Add three fields to Price Master Update requests

## Changes
- Include each selected row’s `AVG_SELL` (Average Selling Rate), `FIN_RATE` (Financial Base Rate), and `CHECK_90` (90% Exception Billing) inside the existing `update.data` payload when Update is clicked.
- Add the matching request fields to **IWM_PMU_EDIT_API** in SAP API Settings.
- Preserve all existing fields, selection rules, read-only indicators, UI design, API endpoint, request-per-row behavior, and success/error handling.

## Technical details
- Extend the existing update field list with the three fields after `PRICE`; use the existing row-value serialization and blank-value handling. Do not convert `CHECK_90` to a boolean or derive it from row selection; send the row’s SAP flag.
- Add `update.data.AVG_SELL`, `update.data.FIN_RATE`, and `update.data.CHECK_90` as column-sourced request mappings, retaining all existing mappings and their settings.
- Regenerate both `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql` together using `scripts/generate-sap-sync.py`.

## Verification
- Add and run focused payload tests verifying the three fields come from each selected row, including checked and blank `CHECK_90` values, while existing payload values remain unchanged.
- Read back the SAP request mappings and check the app’s compilation results.
- Verify the Update flow against SAP if an authorized session and reachable SAP service are available; otherwise report that live verification remains unavailable.