# Add the logged-in SAP user ID to Price Master Update Execute

## Confirmed current state
- Price Master Update Execute calls `IMW_PMU_FETCH_API` through `fetchPriceMaster`.
- The request contains `get_data.plant`, `kunnr`, `R_DIS`, `R_UPD`, `user_name` and `PASSWORD`, but not `user_id`.
- Current SAP API Settings contain those six request mappings, with no `get_data.user_id` mapping.
- The authenticated context supplies the account ID. Existing Price Master Approvals code resolves that account's SAP login ID from `profiles.sap_user_id`.

## Changes
1. Resolve the signed-in SAP user ID on the server from the authenticated account, not from a fixed value or editable input.
2. Add `user_id` inside `get_data` for both Display and Update Execute requests. Do not change the existing mode flags, plants, customer filters, `user_name`, `PASSWORD`, or their validation.
3. Add only `get_data.user_id` to `IMW_PMU_FETCH_API` request mappings, using the existing dynamic-input mapping convention (`source: column`, no static login value). Preserve all existing mappings and API connection settings.
4. Regenerate both `scripts/sync-sap-config.sql` and `scripts/check-sap-config.sql` together using `scripts/generate-sap-sync.py`; review the mapping diff. The expected fetch request field count becomes seven.

## Technical details
- Use the existing authenticated `context.userId` to look up `profiles.sap_user_id`.
- Never use the account UUID as the SAP login ID, or copy the sample username/password into code or settings.
- If the SAP login ID cannot be resolved, stop before sending an incorrectly identified SAP request and show a clear error.
- Keep direct requests and `/sap/raw-invoke` requests using the same payload.
- Leave `IWM_PMU_EDIT_API`, Approve, Reject, screen design and all other SAP integrations unchanged.

## Verification
- Add focused payload tests verifying dynamic `get_data.user_id` in Display and Update modes and unchanged existing field values.
- Check the saved mapping and matching generated scripts, and run the focused tests and build checks.
- Verify the outbound request with a controlled transport check without sending an SAP update, approval or rejection.

## Quality deployment
Deploy the updated application and apply the newly generated sync script, then run its matching check script. Preserve Quality's existing connection settings and credentials; do not rerun the placeholder Quality settings script.
