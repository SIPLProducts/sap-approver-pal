# Add three fields to Price Master approval payloads

## Change
Include these keys for every selected record sent to **PMUA_APPROVE_API** and **PMUA_REJECT_API**:
- `AVG_SELL` — Average Selling Rate
- `FIN_RATE` — Financial Base Rate
- `CHECK_90` — 90% Exception Billing

Use the selected row’s original SAP values, including the original CHECK_90 string (`"X"`, `"x"`, or blank), not the displayed checkbox’s boolean state. If a key is missing or null, send an empty string so all three keys are present.

## Preserve existing behavior
The current code forwards selected rows under `Approve` for approval and `reject` for rejection. Keep those exact names, array structures, all other row fields, remarks edits, request methods, endpoints, authentication, SAP messages, and success handling unchanged. No table or screen design changes.

## SAP API Settings
Add only the three request-field entries to each configuration:
- `Approve[].AVG_SELL`, `Approve[].FIN_RATE`, `Approve[].CHECK_90`
- `reject[].AVG_SELL`, `reject[].FIN_RATE`, `reject[].CHECK_90`

Retain all existing entries and regenerate both sync and check scripts together using the established SAP settings generator.

## Technical details
- Use a small pure payload helper shared by Approve and Reject to preserve each full row and ensure the three keys are included; do not reuse Update serialization, which has a different contract.
- Keep response-only flag interpretation separate from payload construction.
- Document the shared approval payload helper in the project architecture rules.

## Verification
- Add and run focused tests for each new field in both payloads, preserving numbers/string values and CHECK_90 case, blank/missing handling, multiple selected rows, unchanged existing fields, and no response-row mutation.
- Verify the six saved request-field entries and regenerated sync/check scripts.
- Check app errors. Verify the prepared request through the signed-in screen if access is available; do not approve or reject real SAP records merely for testing. Report any live verification limitation.