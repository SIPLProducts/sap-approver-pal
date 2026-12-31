# Price Master Update: logged-in user name

## Scope
Update `IWM_PMU_EDIT_API` to send the signed-in SAP user's ID as `update.user_name` in every per-row Update request, matching the uploaded JSON. Preserve `update.data` and all existing behavior.

## Confirmed current state
- The Update handler currently sends `{ update: { data: payloadData } }`, without `user_name`.
- The current SAP API Settings contain `update.user_name` with source `static` and default `SARVIINFO`.
- Execute already resolves the signed-in account's `profiles.sap_user_id`; use that same trusted lookup for Update.
- Update uses separate direct and raw-middleware transport paths, with one request per selected row.

## Changes
1. Resolve `profiles.sap_user_id` from the authenticated account in the Update handler, once per submission. Do not use a hardcoded ID, account UUID, row value, or caller-supplied user name.
2. Send `{ update: { user_name: sapUserId, data: existingPayloadData } }` for every selected row through both transport paths.
3. If the SAP user ID is missing or cannot be resolved, show a clear error before sending any SAP request.
4. Change only the `update.user_name` mapping for `IWM_PMU_EDIT_API` to a dynamic column source and remove its hardcoded default. Preserve its existing required setting and every other mapping.
5. Regenerate both SAP sync and read-only check scripts with `scripts/generate-sap-sync.py`. Review the complete diff, including any pre-existing settings differences, without modifying unrelated live settings.

## Technical details
- Keep the existing `buildUpdateData` serialization unchanged; add a small pure Update payload helper beside it.
- Use the authenticated handler context to resolve the SAP ID.
- Leave Execute, Approve, Reject, credentials, request methods, endpoints, response handling, validations, row selection, and the screen design unchanged.

## Verification
- Add focused tests proving the logged-in SAP ID is placed at `update.user_name`, existing row serialization is preserved, and every row receives the same authenticated ID.
- Exercise direct and raw-middleware requests with mocked transport, including a caller-provided different user name and missing SAP ID. Do not send a real SAP update.
- Verify the updated SAP mapping and matching generated scripts, run relevant tests, and check the latest build result.

## Quality and Production
Deploy the updated application and run the regenerated settings sync, then the matching read-only check. Do not rerun `quality-sap-config.sql` or overwrite environment-specific connection settings and credentials.
